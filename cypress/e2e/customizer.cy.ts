/**
 * Customizer e2e — verifies user-based settings persistence.
 *
 * The theme/font/color customizations are mirrored to /api/settings so they
 * follow the user. This spec proves the round-trip: authenticate, persist a
 * theme + typography change, then confirm the server echoes it back.
 */
describe("customizer: user-based settings persistence", () => {
  it("persists theme, font and typography settings to the server", () => {
    const username = `cz_${Date.now()}`
    cy.request("POST", "/api/auth/register", { username, password: "pw123456" })
      .its("status").should("eq", 200)

    // Theme + typography change.
    cy.request("PUT", "/api/settings", {
      themeId: "midnight",
      fontId: "inter",
      fontSizeOffset: 3,
      lineHeight: 1.9,
      letterSpacing: 0.02,
      paragraphSpacing: 1.5,
    }).its("status").should("eq", 200)

    // Server must echo every field back.
    cy.request({ url: "/api/settings", failOnStatusCode: false }).then((res) => {
      expect(res.status).to.eq(200)
      expect(res.body.themeId).to.eq("midnight")
      expect(res.body.fontId).to.eq("inter")
      expect(res.body.fontSizeOffset).to.eq(3)
      expect(res.body.lineHeight).to.eq(1.9)
      expect(res.body.letterSpacing).to.eq(0.02)
      expect(res.body.paragraphSpacing).to.eq(1.5)
    })
  })

  it("persists per-theme color overrides and custom themes", () => {
    const username = `cz2_${Date.now()}`
    cy.request("POST", "/api/auth/register", { username, password: "pw123456" })

    cy.request("PUT", "/api/settings", {
      themeId: "paper",
      themeOverrides: { paper: { accent: "#FF5500", background: "#000000" } },
      customThemes: [
        {
          id: "custom_e2e",
          name: "E2E Custom",
          theme: {
            id: "custom_e2e",
            name: "E2E Custom",
            text: "#fff", background: "#111", accent: "#0f0",
            cursor: "#0f0", strikethrough: "#f00", selection: "#00f3",
            highlight: {
              noun: "#fff", pronoun: "#fff", verb: "#fff", adjective: "#fff",
              adverb: "#fff", preposition: "#fff", conjunction: "#fff",
              article: "#fff", interjection: "#fff", url: "#fff",
              number: "#fff", hashtag: "#fff",
            },
          },
          rhymeColors: ["#f00", "#0f0"],
          createdAt: 1,
        },
      ],
    }).its("status").should("eq", 200)

    cy.request({ url: "/api/settings", failOnStatusCode: false }).then((res) => {
      expect(res.body.themeOverrides.paper.accent).to.eq("#FF5500")
      expect(res.body.themeOverrides.paper.background).to.eq("#000000")
      expect(res.body.customThemes).to.have.length(1)
      expect(res.body.customThemes[0].name).to.eq("E2E Custom")
    })
  })

  it("rejects unauthenticated settings access with 401", () => {
    cy.request({ url: "/api/settings", failOnStatusCode: false }).its("status").should("eq", 401)
    cy.request({ url: "/api/settings", method: "PUT", body: { themeId: "paper" }, failOnStatusCode: false })
      .its("status").should("eq", 401)
  })
})
