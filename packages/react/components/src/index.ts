export * from "./theme";
export * from "./utils";
export * from "./infrastructure";
import { initializeDmMessage } from "./components/dm-message/defaults";
import {
  getDmTheme,
  getUnstableRender,
  onDmThemeUpdate,
  setDmPrefixCls,
  setDmPrimaryColor,
  theme,
  unstableSetRender,
  usePersistedPageSize,
  version,
} from "./infrastructure";

type DuskMoonReactGlobals = {
  __duskmoon_react_version?: typeof version;
  __duskmoon_react_theme?: typeof theme;
  __duskmoon_react_helpers?: {
    getDmTheme: typeof getDmTheme;
    getUnstableRender: typeof getUnstableRender;
    onDmThemeUpdate: typeof onDmThemeUpdate;
    setDmPrefixCls: typeof setDmPrefixCls;
    setDmPrimaryColor: typeof setDmPrimaryColor;
    unstableSetRender: typeof unstableSetRender;
    usePersistedPageSize: typeof usePersistedPageSize;
  };
};

initializeDmMessage();

if (typeof window !== "undefined") {
  const duskmoonWindow = window as Window & DuskMoonReactGlobals;
  duskmoonWindow.__duskmoon_react_version = version;
  duskmoonWindow.__duskmoon_react_theme = theme;
  duskmoonWindow.__duskmoon_react_helpers = {
    getDmTheme,
    getUnstableRender,
    onDmThemeUpdate,
    setDmPrefixCls,
    setDmPrimaryColor,
    unstableSetRender,
    usePersistedPageSize,
  };
}

export {
  getDmTheme,
  getUnstableRender,
  onDmThemeUpdate,
  setDmPrefixCls,
  setDmPrimaryColor,
  theme,
  unstableSetRender,
  usePersistedPageSize,
  version,
};
export type { GetProp, GetProps, GetRef } from "./infrastructure";
export type { Breakpoint } from "./components/grid";
export * from "./components/button";
export * from "./components/calendar";
export * from "./components/card";
export * from "./components/chat";
export * from "./components/console-page";
export * from "./components/carousel";
export * from "./components/cascader";
export * from "./components/badge";
export * from "./components/breadcrumb";
export * from "./components/alert";
export * from "./components/affix";
export * from "./components/anchor";
export * from "./components/app";
export * from "./components/auto-complete";
export * from "./components/avatar";
export * from "./components/back-top";
export * from "./components/checkbox";
export * from "./components/col";
export * from "./components/collapse";
export * from "./components/config-provider";
export * from "./components/color-picker";
export * from "./components/date-picker";
export * from "./components/date-time-picker";
export * from "./components/descriptions";
export * from "./components/divider";
export * from "./components/drawer";
export * from "./components/dm-auxiliary";
export * from "./components/dm-breadcrumb";
export * from "./components/dm-drawer";
export * from "./components/dm-layout";
export * from "./components/dm-menu";
export * from "./components/dm-message/DmMessage";
export type * from "./components/dm-message";
export * from "./components/dm-infinite-scroll";
export * from "./components/dm-page-header";
export * from "./components/dm-pagination";
export * from "./components/dm-pro-table";
export * from "./components/dm-provider";
export * from "./components/dm-query";
export * from "./components/dm-search";
export * from "./components/dm-splitter";
export * from "./components/dm-status";
export * from "./components/dm-tabs";
export * from "./components/dm-table";
export * from "./components/dm-toolbar";
export * from "./components/dm-tree";
export * from "./components/dm-truncate";
export * from "./components/dropdown";
export * from "./components/empty";
export * from "./components/flex";
export * from "./components/float-button";
export * from "./components/fab";
export * from "./components/form";
export * from "./components/grid";
export * from "./components/image";
export * from "./components/input";
export * from "./components/input-number";
export * from "./components/layout";
export * from "./components/list";
export * from "./components/mentions";
export * from "./components/menu";
export * from "./components/megamenu";
export * from "./components/message";
export * from "./components/modal";
export * from "./components/notification";
export * from "./components/otp-input";
export * from "./components/pagination";
export * from "./components/popover";
export * from "./components/popconfirm";
export * from "./components/progress";
export * from "./components/qr-code";
export * from "./components/radio";
export * from "./components/rate";
export * from "./components/result";
export * from "./components/row";
export * from "./components/segmented";
export * from "./components/select";
export * from "./components/skeleton";
export * from "./components/slider";
export * from "./components/space";
export * from "./components/spin";
export * from "./components/splitter";
export * from "./components/statistic";
export * from "./components/steps";
export * from "./components/settings";
export * from "./components/switch";
export * from "./components/swap";
export * from "./components/tabs";
export * from "./components/tag";
export * from "./components/table";
export * from "./components/time-picker";
export * from "./components/timeline";
export * from "./components/tooltip";
export * from "./components/tour";
export * from "./components/transfer";
export * from "./components/tree";
export * from "./components/tree-select";
export * from "./components/typography";
export * from "./components/markdown";
export * from "./components/upload";
export * from "./components/watermark";

// Original icons: static renderer only; dynamic names are an explicit ./icon/registry import.
export { DmIcon } from "./components/icon";
export type { DmIconProps } from "./components/icon";
