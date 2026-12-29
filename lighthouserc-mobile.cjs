const config = require("./lighthouserc.cjs");
module.exports = {
  ci: {
    ...config.ci,
    collect: {
      ...config.ci.collect,
      settings: { formFactor: "mobile" }
    },
    assert: {
      assertions: {
        ...config.ci.assert.assertions,
        "total-byte-weight": ["error", { maxNumericValue: 3000000 }]
      }
    }
  }
};
