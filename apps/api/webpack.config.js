const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
const { join } = require('path');

/**
 * Packages webpack must not bundle:
 *
 * - typeorm/pg: TypeORM loads its database driver through a dynamic require
 *   webpack cannot follow, which leaves `pg` unresolvable once bundled.
 * - @nestjs/websockets and @nestjs/microservices: optional Nest features we do
 *   not install. Nest requires them defensively inside try/catch, but webpack
 *   still fails the build trying to resolve them.
 *
 * Everything else stays bundled on purpose: some dependencies (@nestjs/config)
 * ship as ESM only and cannot be `require`d from this CommonJS bundle.
 */
const externalDependencies = [
  'typeorm',
  'pg',
  '@nestjs/websockets/socket-module',
  '@nestjs/microservices',
  '@nestjs/microservices/microservices-module',
];

module.exports = {
  output: {
    path: join(__dirname, 'dist'),
    clean: true,
    ...(process.env.NODE_ENV !== 'production' && {
      devtoolModuleFilenameTemplate: '[absolute-resource-path]',
    }),
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',
      main: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      assets: ['./src/assets'],
      optimization: false,
      outputHashing: 'none',
      generatePackageJson: false,
      sourceMap: true,
      externalDependencies,
    }),
  ],
};
