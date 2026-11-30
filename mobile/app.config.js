const { expo } = require('./app.json');

// Project Pages live at /<repo>/. Leave this unset for a local export at /.
const base = process.env.EXPO_BASE_URL || '';

module.exports = {
  expo: {
    ...expo,
    experiments: {
      ...(expo.experiments || {}),
      ...(base ? { baseUrl: base } : {}),
    },
  },
};
