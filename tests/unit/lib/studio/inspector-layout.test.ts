import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import { createStudioElement } from "@/lib/studio/tree-helpers"
import en from "@/templates/language/en.json"
import ar from "@/templates/language/ar.json"

vi.mock(
  "@/app/(admin)/admincp/studio/[id]/_components/studio-layout-controls",
  () => ({ StudioLayoutControls: () => null })
)
vi.mock(
  "@/app/(admin)/admincp/studio/[id]/_components/studio-widget-controls",
  () => ({ StudioWidgetControls: () => null })
)
vi.mock(
  "@/app/(admin)/admincp/studio/[id]/_components/studio-editorial-controls",
  () => ({ StudioEditorialControls: () => null })
)
vi.mock(
  "@/app/(admin)/admincp/studio/[id]/_components/studio-global-widget-controls",
  () => ({ StudioGlobalWidgetControls: () => null })
)
vi.mock(
  "@/app/(admin)/admincp/studio/[id]/_components/studio-style-controls",
  () => ({ StudioStyleControls: () => null })
)
import { StudioElementInspector } from "@/app/(admin)/admincp/studio/[id]/_components/studio-element-inspector"

it.each([en, ar])(
  "identifies the selected element without visibility controls in Content",
  (dict) => {
    const noop = () => {}
    const html = renderToStaticMarkup(
      createElement(StudioElementInspector, {
        selectedElement: createStudioElement("youtube"),
        panelMode: "inspector",
        onSetPanelMode: noop,
        onDuplicateElement: noop,
        onDeleteElement: noop,
        onAddOrInsertWidget: noop,
        onUpdateElement: noop,
        onUpdateSettings: noop,
        categories: [],
        availableWidgets: [],
        dict,
      })
    )
    expect(html).toContain(dict["admin.studio.el.youtube"])
    expect(html).not.toContain(dict["admin.studio.advanced.responsive_help"])
    expect(html).not.toContain('type="checkbox"')
  }
)
