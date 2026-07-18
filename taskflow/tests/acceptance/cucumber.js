module.exports = {
  default: {
    requireModule: ["ts-node/register"],
    require: ["step-definitions/**/*.ts", "support/**/*.ts"],
    format: ["progress-bar", "summary"],
    paths: ["features/**/*.feature"],
  },
};
