import { parse } from '@babel/parser';
import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE_ROOT = fileURLToPath(new URL('../src', import.meta.url));
const MAX_DESCRIPTION_WORDS = 20;
const TARGET_TYPES = new Set(['ClassDeclaration', 'ClassMethod', 'ClassPrivateMethod', 'FunctionDeclaration']);

/** Собирает JavaScript-файлы всех вложенных каталогов исходного кода. */
async function collectFiles(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    const nested = await Promise.all(entries.map(entry => {
        const path = join(directory, entry.name);
        return entry.isDirectory() ? collectFiles(path) : [path];
    }));
    return nested.flat().filter(path => extname(path) === '.js');
}

/** Возвращает ближайший JSDoc-комментарий без промежуточного программного кода. */
function findJsDoc(node, comments, source) {
    const candidates = comments.filter(comment => comment.type === 'CommentBlock' && comment.value.startsWith('*') && comment.end <= node.start);
    const comment = candidates[candidates.length - 1];
    if (!comment) return null;
    const separator = source.slice(comment.end, node.start).trim();
    const containsOnlyExport = /^export(?:\s+default)?$/u.test(separator);
    if (separator && !containsOnlyExport) return null;
    return comment;
}

/** Извлекает русское описание JSDoc до первой строки с тегом. */
function extractDescription(comment) {
    return comment.value
        .split(/\r?\n/u)
        .map(line => line.replace(/^\s*\*?\s?/u, '').trim())
        .filter(line => line && !line.startsWith('/'))
        .filter(line => !line.startsWith('@'))
        .join(' ')
        .trim();
}

/** Обходит AST и возвращает классы, методы и именованные функции. */
function collectTargets(node, targets = []) {
    if (!node || typeof node !== 'object') return targets;
    if (TARGET_TYPES.has(node.type)) targets.push(node);
    Object.entries(node).forEach(([key, value]) => {
        if (key === 'loc' || key === 'leadingComments' || key === 'trailingComments' || key === 'innerComments') return;
        if (Array.isArray(value)) value.forEach(item => collectTargets(item, targets));
        else if (value && typeof value === 'object') collectTargets(value, targets);
    });
    return targets;
}

/** Возвращает читаемое имя проверяемого класса, метода или функции. */
function getTargetName(node) {
    return node.id?.name ?? node.key?.name ?? node.kind ?? node.type;
}

/** Проверяет JSDoc всех целевых узлов одного исходного файла. */
async function validateFile(path) {
    const source = await readFile(path, 'utf8');
    const ast = parse(source, { sourceType: 'module', plugins: ['importAttributes'], attachComment: true });
    const errors = [];
    collectTargets(ast.program).forEach(node => {
        const comment = findJsDoc(node, ast.comments, source);
        const location = `${relative(SOURCE_ROOT, path)}:${node.loc.start.line}`;
        if (!comment) {
            errors.push(`${location} ${getTargetName(node)}: отсутствует JSDoc`);
            return;
        }
        const description = extractDescription(comment);
        const wordCount = description ? description.split(/\s+/u).length : 0;
        if (!/[А-Яа-яЁё]/u.test(description)) errors.push(`${location}: описание должно быть на русском`);
        if (wordCount === 0 || wordCount > MAX_DESCRIPTION_WORDS) errors.push(`${location}: описание содержит ${wordCount} слов`);
    });
    return errors;
}

const files = await collectFiles(SOURCE_ROOT);
const errors = (await Promise.all(files.map(validateFile))).flat();
if (errors.length > 0) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
} else {
    console.log(`JSDoc проверен: ${files.length} файлов`);
}
