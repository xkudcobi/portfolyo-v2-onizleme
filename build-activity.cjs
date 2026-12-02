const path = require('node:path');
const ts = require('typescript');

module.exports = (source) => ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
  },
}).outputText;

if (require.main === module) {
  const { webpack } = require('next/dist/compiled/webpack/webpack');
  const compiler = webpack({
    mode: 'production',
    context: __dirname,
    entry: './src/activity-drawing.ts',
    target: 'web',
    devtool: false,
    experiments: { outputModule: true },
    output: {
      path: path.join(__dirname, 'assets', 'personal'),
      filename: 'activity-drawing.js',
      library: { type: 'module' },
    },
    resolve: {
      extensions: ['.ts', '.js', '.json'],
      alias: { '@': path.resolve(__dirname, '../src') },
    },
    module: { rules: [{ test: /\.ts$/, use: __filename }] },
    optimization: { minimize: false },
  });

  compiler.run((error, stats) => {
    compiler.close((closeError) => {
      if (error || closeError || stats.hasErrors()) {
        console.error(error || closeError || stats.toString({ all: false, errors: true }));
        process.exitCode = 1;
        return;
      }
      console.log('GitHub activity drawing and contribution snapshot are ready.');
    });
  });
}
