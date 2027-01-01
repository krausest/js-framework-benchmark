const path = require('path');

module.exports = {
  mode: 'production',
  entry: path.join(__dirname, 'src/main.jsx'),
  output: { path: path.join(__dirname, 'dist'), filename: 'main.js' },
  resolve: { extensions: ['.tsx', '.ts', '.js', '.jsx'] },
  module: {
    rules: [
      { test: /\.tsx?$/, loader: 'ts-loader', options: { transpileOnly: true }, exclude: /node_modules/ },
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        loader: 'babel-loader',
        options: {
          babelrc: false, configFile: false,
          presets: [['@babel/preset-react', { pragma: 'Teact.createElement' }]],
        },
      },
    ],
  },
};
