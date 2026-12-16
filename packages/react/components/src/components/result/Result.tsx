import { DmIcon } from "../icon";
import dmCheckIcon from "@duskmoon-dev/icons/ui/check";
import dmWarningTriangleIcon from "@duskmoon-dev/icons/ui/warning-triangle";
import dmCloseIcon from "@duskmoon-dev/icons/ui/close";
import dmInfoCircleIcon from "@duskmoon-dev/icons/ui/info-circle";
import React, { forwardRef } from "react";
import {
  getResultClasses,
  getResultPresentedIconClasses,
  normalizeResultStatus,
  resultExtraClass,
  resultIconClass,
  resultSubTitleClass,
  resultTitleClass,
} from "../../classes/result";
import type { ResultProps, ResultStatus } from "./Result.types";

const statusLabels: Record<ReturnType<typeof normalizeResultStatus>, string> = {
  success: "Success",
  error: "Error",
  info: "Info",
  warning: "Warning",
  "404": "Not found",
  "403": "Forbidden",
  "500": "Server error",
};

function PresentedIconGlyph({
  status,
}: {
  status: ReturnType<typeof normalizeResultStatus>;
}) {
  if (status === "404" || status === "403" || status === "500") {
    return <span aria-hidden="true">{status}</span>;
  }

  if (status === "success") {
    return <DmIcon icon={dmCheckIcon} size={24} />;
  }

  if (status === "warning") {
    return <DmIcon icon={dmWarningTriangleIcon} size={24} />;
  }

  if (status === "error") {
    return <DmIcon icon={dmCloseIcon} size={24} />;
  }

  return <DmIcon icon={dmInfoCircleIcon} size={24} />;
}

function PresentedIcon({ status }: { status: ResultStatus }) {
  const normalizedStatus = normalizeResultStatus(status);

  return (
    <span
      className={getResultPresentedIconClasses(normalizedStatus)}
      aria-label={statusLabels[normalizedStatus]}
      role="img"
    >
      <PresentedIconGlyph status={normalizedStatus} />
    </span>
  );
}

export const Result = forwardRef<HTMLDivElement, ResultProps>(
  (
    {
      status = "info",
      title,
      subTitle,
      icon,
      extra,
      className,
      role = "status",
      ...props
    },
    ref,
  ) => (
    <div
      ref={ref}
      role={role}
      className={getResultClasses({ status, className })}
      {...props}
    >
      <div className={resultIconClass}>
        {icon ?? <PresentedIcon status={status} />}
      </div>
      {title ? <div className={resultTitleClass}>{title}</div> : null}
      {subTitle ? <div className={resultSubTitleClass}>{subTitle}</div> : null}
      {extra ? <div className={resultExtraClass}>{extra}</div> : null}
    </div>
  ),
);

Result.displayName = "Result";
