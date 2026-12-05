import { RunId } from "@t3tools/contracts";
import { GTProvider, initializeGT } from "gt-react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vite-plus/test";

import { useUsageLimitRecoveryBannerItem } from "./UsageLimitRecoveryBanner";

describe("usageLimitRecoveryBannerItem account switch", () => {
  beforeAll(() => {
    initializeGT({ defaultLocale: "en", locales: ["en"] });
  });

  const runId = RunId.make("run-limited");
  const baseProps = {
    runId,
    errorCode: null,
    resetAt: "2099-10-20T18:00:00.000Z",
    stoppedAt: "2099-10-15T01:31:00.000Z",
    settled: false,
    requestPending: false,
    snoozedUntil: null,
    recovery: null,
    timestampFormat: "24-hour" as const,
    onChange: async () => undefined,
  };

  type BannerProps = Parameters<typeof useUsageLimitRecoveryBannerItem>[0];

  function BannerActions({ props }: { props: BannerProps }) {
    return <>{useUsageLimitRecoveryBannerItem(props)?.actions}</>;
  }

  function renderActions(props: BannerProps) {
    return renderToStaticMarkup(
      <GTProvider locale="en" translations={{}}>
        <BannerActions props={props} />
      </GTProvider>,
    );
  }

  it("waits for the reset while the limited account stays picked", () => {
    const markup = renderActions({ ...baseProps, switchedAccount: null });

    expect(markup).toContain("Resume at reset");
    expect(markup).toContain("Snooze until reset");
    expect(markup).not.toContain("Resume now");
  });

  it("offers to resume now when another account is picked", () => {
    const markup = renderActions({
      ...baseProps,
      switchedAccount: { label: "Claude Work", onResumeNow: () => undefined },
    });

    expect(markup).toContain("Resume now on Claude Work");
    expect(markup).not.toContain("Resume at reset");
    expect(markup).not.toContain("Snooze until reset");
    expect(markup).not.toContain("Cancel auto-resume");
  });

  it("keeps an armed auto-resume cancellable after an account switch", () => {
    const markup = renderActions({
      ...baseProps,
      recovery: { runId, resetAt: baseProps.resetAt, autoResume: true },
      switchedAccount: { label: "Claude Work", onResumeNow: () => undefined },
    });

    expect(markup).toContain("Resume now on Claude Work");
    expect(markup).toContain("Cancel auto-resume");
  });

  it("offers the switch even when the reset time is unknown", () => {
    const markup = renderActions({
      ...baseProps,
      resetAt: null,
      switchedAccount: { label: "Claude Work", onResumeNow: () => undefined },
    });

    expect(markup).toContain("Resume now on Claude Work");
  });
});
