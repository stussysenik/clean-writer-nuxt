/**
 * Auth guard e2e — production assurance for the session fix.
 *
 * The bug: protected API routes did `const { userId } = getSession(event)!`.
 * With no session cookie, getSession returns null and destructuring threw an
 * *unhandled* TypeError → HTTP 500. The fix routes those through
 * requireSession(), which throws a clean 401.
 */
describe("auth guard", () => {
  it("returns 401 (not 500) for unauthenticated /api/projects", () => {
    cy.request({
      url: "/api/projects",
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(401)
      // Must be a structured h3 error, never a raw destructure TypeError.
      expect(res.body).to.have.property("statusCode", 401)
      expect(res.body.message).to.match(/not authenticated/i)
    })
  })

  it("returns 401 for every protected route when unauthenticated", () => {
    for (const route of ["/api/documents", "/api/settings", "/api/journal"]) {
      cy.request({ url: route, failOnStatusCode: false }).its("status").should("eq", 401)
    }
    cy.request({ url: "/api/projects", method: "POST", body: {}, failOnStatusCode: false })
      .its("status").should("eq", 401)
  })

  it("issues a session cookie on register and allows authenticated requests", () => {
    const username = `e2e_${Date.now()}`
    cy.request("POST", "/api/auth/register", { username, password: "pw123456" })
      .its("status").should("eq", 200)

    // Cookie set → protected route now returns 200 with data.
    cy.request({ url: "/api/projects", failOnStatusCode: false })
      .its("status").should("eq", 200)

    cy.request({ url: "/api/auth/me" }).then((res) => {
      expect(res.body.username).to.eq(username)
    })
  })

  it("redirects unauthenticated browser visitors to /login", () => {
    cy.visit("/")
    cy.location("pathname").should("eq", "/login")
  })
})
