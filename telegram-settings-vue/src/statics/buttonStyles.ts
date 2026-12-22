import type {ButtonStyle} from "../types/models";

export const buttonStyles: { value: ButtonStyle, name: string, className: string }[] = [
  {value: "", name: "default", className: ""},
  {value: "primary", name: "blue", className: "primary"},
  {value: "success", name: "green", className: "success"},
  {value: "danger", name: "red", className: "danger-bg"}
];

export function buttonClass(style?: ButtonStyle) {
  return buttonStyles.find(({value}) => value === style)?.className ?? "";
}
