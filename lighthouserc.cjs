module.exports = {
  ci: {
    collect: {
      staticDistDir: "./client/dist",
      url: ["http://localhost/"],
      numberOfRuns: 3,
      settings: { preset: "desktop" }
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.75 }],
        "categories:accessibility": ["warn", { minScore: 0.9 }],
        "total-byte-weight": ["error", { maxNumericValue: 7000000 }]
      }
    }
  }
};
