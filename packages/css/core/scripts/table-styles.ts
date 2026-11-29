// Regenerate the compatibility style object after editing table.css.
import postcss, { type Container } from "postcss";
import { readFileSync, writeFileSync } from "node:fs";

interface StyleRules {
  [key: string]: string | StyleRules;
}

function collectRules(container: Container): StyleRules {
  const styles: StyleRules = {};
  container.each((rule) => {
    if (rule.type === "atrule") {
      const nested = collectRules(rule);
      if (rule.name === "layer") Object.assign(styles, nested);
      else styles[`@${rule.name} ${rule.params}`] = nested;
    } else if (rule.type === "rule") {
      const declarations: Record<string, string> = {};
      rule.walkDecls((decl) => {
        const key = decl.prop.startsWith("--")
          ? decl.prop
          : decl.prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
        declarations[key] = decl.value;
      });
      styles[rule.selector.replace(/,\s*\n\s*/g, ", ")] = declarations;
    }
  });
  return styles;
}

export function tableStyleSource(css: string) {
  const styles = collectRules(postcss.parse(css));
  return (
    "// Generated from table.css by scripts/table-styles.ts\n" +
    "export const tableStyles = " +
    JSON.stringify(styles, null, 2) +
    ";\n"
  );
}

if (import.meta.main) {
  const base = new URL("../src/components/", import.meta.url);
  writeFileSync(
    new URL("table.ts", base),
    tableStyleSource(readFileSync(new URL("table.css", base), "utf8")),
  );
}
