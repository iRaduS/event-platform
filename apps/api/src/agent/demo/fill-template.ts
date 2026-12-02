/** Replaces `{name}` with `vars.name`; a missing value is a script bug and throws. */
export function fillTemplate(template: string, vars: Readonly<Record<string, string>>): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = vars[name];
    if (value === undefined) throw new Error(`Demo script placeholder {${name}} has no value`);
    return value;
  });
}
