import React from "react";
import { DmIcon } from "../../packages/react/components/src/components/icon/DmIcon";
import { Rate } from "../../packages/react/components/src/components/rate/Rate";
import close from "@duskmoon-dev/icons/ui/close";
import arrow from "@duskmoon-dev/icons/ui/arrow-right";
import star from "@duskmoon-dev/icons/ui/star";
import calendar from "@duskmoon-dev/icons/ui/calendar";

export function Fixture() {
  return (
    <main style={{ padding: 32, fontFamily: "sans-serif", color: "#37425e" }}>
      <h1>Original icon adapter verification</h1>
      <section
        aria-label="Accessible titles"
        style={{ display: "flex", gap: 24, alignItems: "center" }}
      >
        <DmIcon icon={calendar} title="日历" size={24} />
        <DmIcon icon={star} title="收藏" size={24} variant="solid" />
        <button type="button" aria-label="关闭" className="btn btn-square">
          <DmIcon icon={close} size={20} />
        </button>
      </section>
      <h2>Outline / selected / RTL</h2>
      <section
        aria-label="State comparison"
        style={{ display: "flex", gap: 24 }}
      >
        <DmIcon icon={star} size={48} label="未选中" />
        <DmIcon icon={star} size={48} variant="solid" label="已选中" />
        <DmIcon icon={arrow} size={48} label="下一步" direction="rtl" mirror />
        <DmIcon
          icon={arrow}
          size={48}
          label="向右"
          direction="rtl"
          mirror={false}
        />
      </section>
      <h2>Interactive rating</h2>
      <Rate defaultValue={1.5} allowHalf aria-label="满意度" />
    </main>
  );
}
