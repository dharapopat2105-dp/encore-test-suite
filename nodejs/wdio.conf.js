exports.config = {
  user: process.env.BROWSERSTACK_USERNAME,
  key: process.env.BROWSERSTACK_ACCESS_KEY,

  // The BrowserStack service sends results to Test Reporting & Analytics
  // (testObservability) and marks each App Automate session passed/failed.
  services: [
    [
      "browserstack",
      {
        app: "bs://2e1528cff04a5deacdc1b2a8398513bd23ee056f",
        testObservability: true,
        testObservabilityOptions: {
          projectName: "Encore Hackathon",
          buildName: "Encore Hackathon",
        },
      },
    ],
  ],

  specs: ["./test/specs/**/*.js"],
  maxInstances: 1,

  capabilities: [
    {
      platformName: "Android",
      "appium:deviceName": "Samsung Galaxy S23",
      "appium:platformVersion": "13.0",
      "bstack:options": {
        projectName: "Encore Hackathon",
        buildName: "Encore Hackathon",
        sessionName: "VIP booking payment - Samsung Galaxy S23",
      },
    },
  ],

  logLevel: "info",
  framework: "mocha",
  reporters: ["spec"],
  mochaOpts: { ui: "bdd", timeout: 180000 },

  // Report the session status (and the failure reason) to BrowserStack after each test.
  afterTest: async function (test, context, { error, passed }) {
    const status = passed ? "passed" : "failed";
    const reason = passed ? "Test passed" : String((error && error.message) || "Test failed");
    const payload = {
      action: "setSessionStatus",
      arguments: { status, reason: reason.slice(0, 250) },
    };
    await browser.execute(`browserstack_executor: ${JSON.stringify(payload)}`);
  },
};
