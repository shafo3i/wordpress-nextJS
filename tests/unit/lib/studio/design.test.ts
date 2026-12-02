import { describe, expect, it } from "vitest"
import { studioDocumentSchema } from "@/db/schema/cms-studio"
import { studioDesignSchema } from "@/db/schema/cms-studio-design"
import {
  effectiveStudioDesign,
  studioDesignPresentation,
  studioDesignForDevice,
} from "@/lib/studio/design"
import { createStudioElement } from "@/lib/studio/tree-helpers"

it("validates news image sizing and retains it through Studio document saves", () => {
  const design = { imageAspectRatio: "4/3", imageFit: "contain", imagePosition: "top" } as const
  const element = createStudioElement("block_recent_posts")
  element.settings.design = design
  const document = studioDocumentSchema.parse({ version: "1.0", pageTemplate: "studio_canvas", elements: [element] })
  expect(document.elements[0].settings.design).toMatchObject(design)
  expect(studioDesignPresentation(design).style).toMatchObject({ "--s-imageaspectratio": "4/3", "--s-imagefit": "contain", "--s-imageposition": "top" })
  expect(studioDesignSchema.safeParse({ imageFit: "url(javascript:alert(1))" }).success).toBe(false)
  expect(studioDesignPresentation({}).attributes).not.toHaveProperty("data-s-imageaspectratio")
})
import {
  getStudioContentRequest,
  studioContentRequestKey,
} from "@/lib/studio/content"

describe("Studio design persistence", () => {
  it("persists only supported title hover styles and preserves layout defaults", () => {
    for (const titleHoverStyle of ["none", "underline", "color", "underline-color"]) {
      const design = studioDesignSchema.parse({ titleHoverStyle })
      expect(studioDesignPresentation(design).attributes["data-s-title-hover"]).toBe(titleHoverStyle)
    }
    expect(studioDesignSchema.safeParse({ titleHoverStyle: "url(javascript:alert(1))" }).success).toBe(false)
    expect(studioDesignPresentation({}).attributes).not.toHaveProperty("data-s-title-hover")
  })
  it("validates and persists button surface states, spacing and typography", () => {
    const input = {
      button: {
        padding: { top: 0, right: 12, bottom: 0, left: 12 },
        radius: 0,
        width: "full",
        background: "#123456",
        hover: { color: "#ffffff" },
        focus: { background: "#abcdef" },
      },
      typography: { button: { desktop: { size: 20 }, mobile: { size: 16 } } },
      borders: { button: { style: "solid", widths: { bottom: 2 } } },
    }
    expect(studioDesignSchema.parse(input)).toEqual(input)
    expect(
      studioDesignSchema.safeParse({ button: { padding: { top: -2 } } }).success
    ).toBe(false)
    expect(
      studioDesignSchema.safeParse({
        button: { hover: { background: "url(unsafe)" } },
      }).success
    ).toBe(false)
    const presentation = studioDesignPresentation(
      studioDesignSchema.parse(input)
    )
    expect(presentation.style).toMatchObject({
      "--s-button-padding-top": "0px",
      "--s-button-radius": "0px",
      "--s-button-focus-background": "#abcdef",
    })
  })
  it("retains target-specific borders and zero sides through document saves", () => {
    const element = createStudioElement("block_recent_posts")
    const design = studioDesignSchema.parse({
      borders: {
        card: {
          style: "solid",
          color: "#123456",
          widths: { top: 0, right: 0, bottom: 2, left: 0 },
        },
        sectionHeading: { style: "dashed", widths: { bottom: 3 } },
      },
    })
    element.settings.design = design
    const document = studioDocumentSchema.parse({
      version: "1.0",
      pageTemplate: "studio_full_width",
      elements: [element],
    })
    expect(document.elements[0].settings.design).toEqual({
      borders: {
        card: {
          style: "solid",
          color: "#123456",
          widths: { top: 0, right: 0, bottom: 2, left: 0 },
        },
        sectionHeading: { style: "dashed", widths: { bottom: 3 } },
      },
    })
    const output = studioDesignPresentation(design)
    expect(output.attributes).toHaveProperty("data-s-border-card-bottom")
    expect(output.style).toMatchObject({
      "--s-border-card-top": "0px",
      "--s-border-card-bottom": "2px",
      "--s-border-sectionHeading-style": "dashed",
    })
    expect(output.attributes).not.toHaveProperty("data-s-border-image-bottom")
  })

  it("rejects unsafe or unsupported target border values", () => {
    for (const border of [
      { widths: { top: -1 } },
      { widths: { left: 21 } },
      { style: "url(test)" },
      { color: "red;display:none" },
    ]) {
      expect(
        studioDesignSchema.safeParse({ borders: { card: border } }).success
      ).toBe(false)
    }
  })
  it("preserves independent border visibility, including explicit false values", () => {
    const design = studioDesignSchema.parse({
      cardBorders: false,
      postDividers: true,
      sectionTitleBorder: false,
    })
    expect(
      studioDesignPresentation(JSON.parse(JSON.stringify(design))).attributes
    ).toMatchObject({
      "data-s-card-borders": "false",
      "data-s-post-dividers": "true",
      "data-s-section-title-border": "false",
    })
    expect(studioDesignPresentation({}).attributes).not.toHaveProperty(
      "data-s-card-borders"
    )
    expect(
      studioDesignSchema.safeParse({ postDividers: "false" }).success
    ).toBe(false)
  })
  it("uses the selected Studio preview device and preserves size units without mutating saved settings", () => {
    const design = studioDesignSchema.parse({
      typography: {
        title: {
          desktop: { size: 1.5, unit: "rem", color: "#333333" },
          mobile: { size: 18 },
        },
      },
    })
    const mobile = studioDesignPresentation(
      studioDesignForDevice(design, "mobile")
    )
    expect(mobile.style).toMatchObject({
      "--s-title-size-desktop": "18px",
      "--s-title-color-desktop": "#333333",
    })
    expect(mobile.attributes).not.toHaveProperty("data-s-title-size-mobile")
    expect(design.typography?.title?.desktop?.unit).toBe("rem")
  })
  it("retains typography, responsive overrides, square corners and zero spacing after save", () => {
    const element = createStudioElement("block_recent_posts")
    element.settings.design = {
      typography: {
        title: {
          desktop: { size: 24, unit: "px", weight: "700" },
          mobile: { size: 1.2, unit: "rem" },
        },
      },
      cardRadius: { topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 },
      gap: 0,
    }
    const saved = studioDocumentSchema.parse(
      JSON.parse(
        JSON.stringify({
          version: "1.0",
          pageTemplate: "studio_full_width",
          elements: [element],
        })
      )
    )
    expect(saved.elements[0].settings.design).toEqual(element.settings.design)
    const output = studioDesignPresentation(saved.elements[0].settings.design)
    expect(output.style).toMatchObject({
      "--s-title-size-desktop": "24px",
      "--s-title-size-mobile": "1.2rem",
      "--s-card-radius": "0px 0px 0px 0px",
      "--s-gap": "0px",
    })
  })
  it("does not introduce desktop overrides for mobile-only settings", () => {
    const output = studioDesignPresentation({
      typography: { title: { mobile: { size: 18 } } },
    })
    expect(output.attributes).toHaveProperty("data-s-title-size-mobile")
    expect(output.attributes).not.toHaveProperty("data-s-title-size-desktop")
  })
  it("applies legacy zero radius and general typography to inner widget content", () => {
    const design = effectiveStudioDesign({
      borderRadius: 0,
      fontSize: 22,
      design: { typography: { title: { desktop: { size: 30 } } } },
    })
    expect(design.imageRadius?.topLeft).toBe(0)
    expect(design.typography?.title?.desktop?.size).toBe(30)
    expect(design.typography?.excerpt?.desktop?.size).toBe(22)
  })
  it.each([
    "url(https://example.test/x)",
    "red; background: url(x)",
    "expression(alert(1))",
  ])("rejects unsafe style values: %s", (color) => {
    expect(
      studioDesignSchema.safeParse({
        typography: { title: { desktop: { color } } },
      }).success
    ).toBe(false)
  })
  it("rejects invalid sizes and keeps old documents valid without design settings", () => {
    expect(studioDesignSchema.safeParse({ thumbnailWidth: -50 }).success).toBe(
      false
    )
    const element = createStudioElement("block_news_list")
    expect(
      studioDocumentSchema.safeParse({
        version: "1.0",
        pageTemplate: "studio_full_width",
        elements: [element],
      }).success
    ).toBe(true)
  })
  it("uses distinct locale-aware query keys for popular and recent content", () => {
    const popular = createStudioElement("block_popular_posts").settings
      .blockConfig!
    const recent =
      createStudioElement("block_recent_posts").settings.blockConfig!
    expect(getStudioContentRequest(popular, "ar").sort).toBe("popular")
    expect(
      studioContentRequestKey(getStudioContentRequest(popular, "ar"))
    ).not.toBe(studioContentRequestKey(getStudioContentRequest(recent, "ar")))
    expect(
      studioContentRequestKey(getStudioContentRequest(popular, "en"))
    ).not.toBe(studioContentRequestKey(getStudioContentRequest(popular, "ar")))
    expect(popular.title).toBe("")
  })
})

describe("independent radius inheritance", () => {
  it("accepts a single explicit corner without forcing other corners to zero", () => {
    const design = studioDesignSchema.parse({ cardRadius: { topLeft: 0 } })
    const result = studioDesignPresentation(design)
    expect(result.style).toMatchObject({ "--s-card-radius-topLeft": "0px" })
    expect(result.style).not.toHaveProperty("--s-card-radius")
    expect(result.attributes).toHaveProperty("data-s-card-radius-topleft")
    expect(result.attributes).not.toHaveProperty("data-s-card-radius-topright")
  })
  it("inherits missing corners from a legacy radius while preserving an explicit zero", () => {
    const result = effectiveStudioDesign({
      borderRadius: 12,
      design: { imageRadius: { topLeft: 0 } },
    })
    expect(result.imageRadius).toEqual({
      topLeft: 0,
      topRight: 12,
      bottomRight: 12,
      bottomLeft: 12,
    })
  })
})
