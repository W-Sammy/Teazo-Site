/**
 * Tests the Owner-exclusive Maintenance page.
 *
 * Covers:
 * - Server-side administrator authorization.
 * - Owner access to maintenance resources.
 * - Direct page access restrictions for regular Admins.
 * - Authentication failure handling.
 * - Finalized User Manual and Maintenance Manual links.
 * - Published PDF file availability and signatures.
 * - GitHub repository link configuration.
 * - External link security attributes.
 *
 * Authentication and Next.js navigation are mocked.
 * No real sessions or external services are accessed.
 * Published PDF files are checked on the local filesystem.
 */

// @vitest-environment jsdom

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  cleanup,
  render,
  screen,
  within,
} from "@testing-library/react";

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { ComponentProps } from "react";

import { requireAdminPage } from "@/app/lib/admin";

// Isolate the page's authorization behavior from
// real authentication sessions and database requests.
vi.mock("@/app/lib/admin", () => ({
  requireAdminPage: vi.fn(),
}));

// Preserve internal link destinations without requiring
// the Next.js application router.
vi.mock("next/link", () => ({
  default: ({
    children,
    onClick,
    ...props
  }: ComponentProps<"a">) => (
    <a
      {...props}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
    >
      {children}
    </a>
  ),
}));

import AdminMaintenancePage from "./page";

const owner = {
  id: "owner-1",
  role_id: 1,
};

const admin = {
  id: "admin-1",
  role_id: 2,
};

// Expected public document destinations and filenames.
// These documents are approved for public access,
// while the Maintenance page remains Owner-exclusive.
const manuals = [
  {
    title: "User Manual",
    href: "/manuals/TEAZO_User_Manual.pdf",
    filename: "TEAZO_User_Manual.pdf",
  },
  {
    title: "Maintenance Manual",
    href: "/manuals/TEAZO_Maintenance_Manual.pdf",
    filename: "TEAZO_Maintenance_Manual.pdf",
  },
] as const;

// Supply an authenticated administrator with a specific role.
// Only the role ID is used by the Maintenance page.
function authenticateAs(
  account: typeof owner | typeof admin,
) {
  vi.mocked(requireAdminPage).mockResolvedValue(
    account as Awaited<
      ReturnType<typeof requireAdminPage>
    >,
  );
}

// Resolve the async server component before rendering it.
// This tests the page's actual authorization branch.
async function renderMaintenancePage() {
  const page = await AdminMaintenancePage();

  return render(page);
}

// Scope each PDF link lookup to its own resource card
// because both manual links use the same accessible label.
function getResourceCard(title: string) {
  const heading = screen.getByRole("heading", {
    name: title,
    level: 2,
  });

  const card = heading.closest("section");

  if (!card) {
    throw new Error(`Resource card not found: ${title}`);
  }

  return within(card);
}

describe("Owner-exclusive Maintenance page", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    authenticateAs(owner);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  // Every request must pass through the existing
  // administrator authentication guard.
  it("requires an authenticated administrator session", async () => {
    await renderMaintenancePage();

    expect(
      requireAdminPage,
    ).toHaveBeenCalledOnce();

    expect(
      requireAdminPage,
    ).toHaveBeenCalledWith(2);
  });

  // The Owner may access the Maintenance page and
  // all three configured resource cards.
  it("allows the Owner to access Maintenance", async () => {
    authenticateAs(owner);

    await renderMaintenancePage();

    expect(
      screen.getByRole("heading", {
        name: "Maintenance",
        level: 1,
      }),
    ).toBeTruthy();

    expect(
      screen.queryByRole("alert"),
    ).toBeNull();

    for (const title of [
      "User Manual",
      "Maintenance Manual",
      "GitHub Repository",
    ]) {
      expect(
        screen.getByRole("heading", {
          name: title,
          level: 2,
        }),
      ).toBeTruthy();
    }
  });

  // Direct page access must be denied to regular Admins,
  // independently of sidebar link visibility.
  it("denies direct Maintenance page access to regular Admins", async () => {
    authenticateAs(admin);

    await renderMaintenancePage();

    const alert = screen.getByRole("alert");

    expect(
      within(alert).getByRole("heading", {
        name: "Access denied",
      }),
    ).toBeTruthy();

    expect(
      within(alert).getByText(
        "Only the Owner can access maintenance resources.",
      ),
    ).toBeTruthy();
  });

  // Unauthorized administrators must not receive the
  // Maintenance page's resource cards or resource links.
  // This does not restrict direct access to published PDFs.
  it("does not expose maintenance resources to regular Admins", async () => {
    authenticateAs(admin);

    const { container } =
      await renderMaintenancePage();

    for (const title of [
      "Maintenance",
      "User Manual",
      "Maintenance Manual",
      "GitHub Repository",
    ]) {
      expect(
        screen.queryByRole("heading", {
          name: title,
        }),
      ).toBeNull();
    }

    expect(
      screen.queryByRole("link", {
        name: "Open GitHub Repository",
      }),
    ).toBeNull();

    expect(
      screen.queryByRole("link", {
        name: "Open PDF",
      }),
    ).toBeNull();

    for (const manual of manuals) {
      expect(
        container.querySelector(
          `a[href="${manual.href}"]`,
        ),
      ).toBeNull();
    }

    expect(
      screen.queryByText("Coming soon"),
    ).toBeNull();
  });

  // Denied administrators should have a clear route
  // back to the shared administration dashboard.
  it("provides a dashboard return link when access is denied", async () => {
    authenticateAs(admin);

    await renderMaintenancePage();

    const link = screen.getByRole("link", {
      name: "Return to Dashboard",
    });

    expect(
      link.getAttribute("href"),
    ).toBe("/admin");
  });

  // Authentication failures must prevent the Maintenance
  // page from rendering any resource cards or links.
  it("propagates authentication failures without rendering resources", async () => {
    const authenticationFailure =
      new Error("Authentication required");

    vi.mocked(
      requireAdminPage,
    ).mockRejectedValueOnce(
      authenticationFailure,
    );

    await expect(
      AdminMaintenancePage(),
    ).rejects.toBe(
      authenticationFailure,
    );

    for (const title of [
      "User Manual",
      "Maintenance Manual",
      "GitHub Repository",
    ]) {
      expect(
        screen.queryByRole("heading", {
          name: title,
        }),
      ).toBeNull();
    }

    expect(
      screen.queryByRole("link", {
        name: "Open PDF",
      }),
    ).toBeNull();

    expect(
      screen.queryByRole("link", {
        name: "Open GitHub Repository",
      }),
    ).toBeNull();
  });

  // The page should explain its purpose in language
  // appropriate for the business Owner.
  it("displays the Maintenance page introduction", async () => {
    await renderMaintenancePage();

    expect(
      screen.getByText(
        "Access user guides and resources for your Teazo website.",
      ),
    ).toBeTruthy();
  });

  // Both finalized manuals must have working resource
  // configurations pointing to their published PDF paths.
  for (const manual of manuals) {
    it(`links the ${manual.title} to its finalized PDF`, async () => {
      await renderMaintenancePage();

      const card = getResourceCard(manual.title);

      const link = card.getByRole("link", {
        name: "Open PDF",
      });

      expect(
        link.getAttribute("href"),
      ).toBe(manual.href);

      expect(
        card.queryByText("Coming soon"),
      ).toBeNull();
    });
  }

  // Verify that both finalized manuals are available
  // and that no unfinished placeholders remain.
  it("displays both finalized PDF resources without placeholders", async () => {
    await renderMaintenancePage();

    expect(
      screen.getAllByRole("link", {
        name: "Open PDF",
      }),
    ).toHaveLength(2);

    expect(
      screen.queryByText("Coming soon"),
    ).toBeNull();
  });

  // The temporary static menu PDF was used only for
  // manual verification and must not remain linked.
  it("does not expose the temporary menu PDF", async () => {
    const { container } =
      await renderMaintenancePage();

    expect(
      container.querySelector(
        'a[href="/teazo-menu.pdf"]',
      ),
    ).toBeNull();

    expect(
      screen.getAllByRole("link", {
        name: "Open PDF",
      }),
    ).toHaveLength(2);
  });

  // Verify the repository destination is a plain URL
  // rather than an incorrectly formatted Markdown link.
  it("links to the correct Teazo GitHub repository", async () => {
    await renderMaintenancePage();

    const link = screen.getByRole("link", {
      name: "Open GitHub Repository",
    });

    expect(
      link.getAttribute("href"),
    ).toBe(
      "https://github.com/W-Sammy/Teazo-Site",
    );
  });

  // All resource links should open separately so the
  // Owner does not lose the current Maintenance page.
  it("opens all resources in a new browser tab", async () => {
    await renderMaintenancePage();

    const links = screen.getAllByRole("link");

    expect(links).toHaveLength(3);

    for (const link of links) {
      expect(
        link.getAttribute("target"),
      ).toBe("_blank");
    }
  });

  // Resource links opened in a new tab must retain
  // the appropriate browser security attributes.
  it("uses safe external link attributes for all resources", async () => {
    await renderMaintenancePage();

    const links = screen.getAllByRole("link");

    expect(links).toHaveLength(3);

    for (const link of links) {
      const relationship =
        link.getAttribute("rel")?.split(/\s+/);

      expect(relationship).toContain("noopener");
      expect(relationship).toContain("noreferrer");
    }
  });

  // Internal developer guides must remain separate from
  // the approved Owner-facing maintenance resources.
  it("does not display internal developer documentation resources", async () => {
    await renderMaintenancePage();

    for (const title of [
      "Developer Manual",
      "Developer Guide",
      "Automated Testing Guide",
      "Database Migration Guide",
    ]) {
      expect(
        screen.queryByRole("heading", {
          name: title,
        }),
      ).toBeNull();
    }
  });

  // The renamed page must no longer use Documentation
  // as its primary heading.
  it("uses Maintenance instead of the obsolete Documentation heading", async () => {
    await renderMaintenancePage();

    expect(
      screen.getByRole("heading", {
        name: "Maintenance",
        level: 1,
      }),
    ).toBeTruthy();

    expect(
      screen.queryByRole("heading", {
        name: "Documentation",
        level: 1,
      }),
    ).toBeNull();
  });

  // Check that each configured PDF is backed by an actual
  // nonempty file with the expected PDF header and EOF marker.
  // These checks do not replace browser rendering verification.
  for (const manual of manuals) {
    it(`includes a published PDF file for the ${manual.title}`, () => {
      const filePath = resolve(
        process.cwd(),
        "public",
        "manuals",
        manual.filename,
      );

      expect(
        existsSync(filePath),
      ).toBe(true);

      const document = readFileSync(filePath);

      expect(
        document.length,
      ).toBeGreaterThan(0);

      expect(
        document.subarray(0, 5).toString("ascii"),
      ).toBe("%PDF-");

      expect(
        document
          .subarray(-1024)
          .toString("ascii"),
      ).toContain("%%EOF");
    });
  }
});