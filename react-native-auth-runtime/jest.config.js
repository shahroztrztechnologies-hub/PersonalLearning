module.exports = {
  preset: 'react-native',
  testPathIgnorePatterns: ['/node_modules/', '/lib/', '/examples/'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-native-community)/)',
  ],
  modulePathIgnorePatterns: ['<rootDir>/lib/'],
};
