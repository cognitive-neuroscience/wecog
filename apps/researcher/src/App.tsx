import { greeting } from "@wecog/shared";
import { Heading } from "@wecog/ui";

export function App() {
  return <Heading>{greeting("Researcher app")}</Heading>;
}
