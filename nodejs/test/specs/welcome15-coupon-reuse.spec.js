// TC-149: Verify WELCOME15 coupon cannot be reused for the fourth booking.
// Precondition: WELCOME15 has already been used successfully earlier in the
// same session (booking 2). Booking 1 and 3 are made without a coupon.
// Booking 4 must reject WELCOME15 with an inline error, apply no discount,
// and complete with Total equal to Subtotal.

const EVENT_RESOURCE_ID = "event-card-evt-01"; // "Neon Skyline"
const COUPON = "WELCOME15";
// Every booking needs a fresh seat: a booked seat is disabled for later bookings.
// Row C is Standard tier ($65) for this event's venue.
const SEATS = ["seat-C1", "seat-C2", "seat-C3", "seat-C4"];

const byResourceId = (id) => `android=new UiSelector().resourceId("${id}")`;

async function tap(selector, timeout = 15000) {
  const element = await $(selector);
  await element.waitForDisplayed({ timeout });
  await element.click();
  return element;
}

async function openEventAndSelectSeat(seatResourceId) {
  const eventListScreen = await $(byResourceId("event-list-screen"));
  await eventListScreen.waitForExist({ timeout: 20000 });
  const eventCard = await $(
    `android=new UiScrollable(new UiSelector().resourceId("event-list").scrollable(true)).scrollIntoView(new UiSelector().resourceId("${EVENT_RESOURCE_ID}"))`
  );
  await eventCard.waitForExist({ timeout: 20000 });
  await eventCard.click();

  await tap(byResourceId("select-seat-button"));
  await tap(byResourceId(seatResourceId));
  await tap(byResourceId("seat-selection-continue-button"));
}

async function applyCoupon(code) {
  const input = await $(byResourceId("discount-input"));
  await input.waitForDisplayed({ timeout: 15000 });
  await input.setValue(code);
  await tap(byResourceId("discount-apply-button"));
}

async function payAndWaitForConfirmation() {
  await tap(byResourceId("payment-pay-button"));
  const confirmationScreen = await $(byResourceId("confirmation-screen"));
  await confirmationScreen.waitForDisplayed({ timeout: 30000 });
}

describe("WELCOME15 coupon reuse (TC-149)", () => {
  it("rejects WELCOME15 on the fourth booking once it was already used successfully", async () => {
    // Booking 1 — no coupon
    await tap(byResourceId("continue-as-guest-button"));
    await openEventAndSelectSeat(SEATS[0]);
    await tap(byResourceId("discount-continue-button"));
    await payAndWaitForConfirmation();
    await tap(byResourceId("confirmation-done-button"));

    // Booking 2 — WELCOME15 is valid from the second booking onward; use it successfully
    await openEventAndSelectSeat(SEATS[1]);
    await applyCoupon(COUPON);
    const removeButton = await $(byResourceId("discount-remove-button"));
    await removeButton.waitForDisplayed({ timeout: 15000 });
    await tap(byResourceId("discount-continue-button"));
    await payAndWaitForConfirmation();
    await tap(byResourceId("confirmation-done-button"));

    // Booking 3 — no coupon
    await openEventAndSelectSeat(SEATS[2]);
    await tap(byResourceId("discount-continue-button"));
    await payAndWaitForConfirmation();
    await tap(byResourceId("confirmation-done-button"));

    // Booking 4 — Step 1: WELCOME15 must be rejected with an inline error
    await openEventAndSelectSeat(SEATS[3]);
    await applyCoupon(COUPON);

    // The coupon must not be applied: the "applied" state (Remove button) must not appear.
    const appliedRemoveButton = await $(byResourceId("discount-remove-button"));
    expect(await appliedRemoveButton.isExisting()).toBe(false);

    // Step 2: continue to payment; no discount, Total equals Subtotal
    await tap(byResourceId("discount-continue-button"));
    const subtotal = await $(byResourceId("payment-subtotal"));
    await subtotal.waitForDisplayed({ timeout: 15000 });
    const discountRow = await $(byResourceId("payment-discount-row"));
    expect(await discountRow.isExisting()).toBe(false);
    const total = await $(byResourceId("payment-total"));
    const subtotalValue = (await subtotal.getText()).replace(/[^0-9.]/g, "");
    const totalValue = (await total.getText()).replace(/[^0-9.]/g, "");
    expect(totalValue).toBe(subtotalValue);

    // Booking completes normally without a stuck loading state
    await payAndWaitForConfirmation();
    const confirmationPrice = await $(byResourceId("confirmation-price"));
    expect((await confirmationPrice.getText()).replace(/[^0-9.]/g, "")).toBe(subtotalValue);
  });
});
