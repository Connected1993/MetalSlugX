const path = require('path');

module.exports = {
    entry: './src/index.js',
    output: {
        filename: 'game.js',
        path: path.resolve(__dirname, 'dist'),
    },
    module: {
        rules: [],
    },
    resolve: {
        extensions: ['.js'],
        alias: {
            '@': path.resolve(__dirname, 'src'),
        },
    },
    devServer: {
        static: {
            directory: path.join(__dirname, 'public'),
        },
        compress: true,
        port: 8080,
        hot: true,
    },
};
