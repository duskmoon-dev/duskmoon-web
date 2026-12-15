import { DmIcon } from "../icon";
import dmInfoCircleIcon from "@duskmoon-dev/icons/ui/info-circle";
import React, { forwardRef, useEffect, useState } from "react";
import {
  dmAuxiliaryActionClass,
  dmAuxiliaryActionsClass,
  dmAuxiliaryCloseClass,
  dmAuxiliaryContainerClass,
  dmAuxiliaryContentClass,
  dmAuxiliaryIconClass,
  getDmAuxiliaryClasses,
} from "../../classes/dm-auxiliary";
import type { DmAuxiliaryProps } from "./DmAuxiliary.types";

const defaultIcon = <DmIcon icon={dmInfoCircleIcon} size={21} />;

function hasRenderableContent(content?: string, children?: React.ReactNode) {
  return Boolean(content || children);
}

export const DmAuxiliary = forwardRef<HTMLDivElement, DmAuxiliaryProps>(
  (
    {
      content = "",
      children,
      hideClose = false,
      icon = defaultIcon,
      actions,
      extra,
      onClose,
      className,
      ...props
    },
    ref,
  ) => {
    const [closed, setClosed] = useState(
      !hasRenderableContent(content, children),
    );

    useEffect(() => {
      setClosed(!hasRenderableContent(content, children));
    }, [children, content]);

    if (closed) return null;

    function handleClose() {
      setClosed(true);
      onClose?.();
    }

    return (
      <div
        {...props}
        ref={ref}
        className={getDmAuxiliaryClasses({ closed, className })}
      >
        <div className={dmAuxiliaryContainerClass}>
          {icon ? <span className={dmAuxiliaryIconClass}>{icon}</span> : null}
          <div className={dmAuxiliaryContentClass}>
            {children ?? <span dangerouslySetInnerHTML={{ __html: content }} />}
          </div>
          {actions?.length ? (
            <div className={dmAuxiliaryActionsClass}>
              {actions.map((action, index) => (
                <button
                  key={index}
                  type="button"
                  className={dmAuxiliaryActionClass}
                  disabled={action.disabled}
                  onClick={action.onClick}
                >
                  {action.label}
                </button>
              ))}
            </div>
          ) : null}
          {extra}
          {!hideClose ? (
            <button
              type="button"
              className={dmAuxiliaryCloseClass}
              aria-label="Close auxiliary"
              onClick={handleClose}
            >
              x
            </button>
          ) : null}
        </div>
      </div>
    );
  },
);

DmAuxiliary.displayName = "DmAuxiliary";

export default DmAuxiliary;
