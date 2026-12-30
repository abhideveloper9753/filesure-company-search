import { loadCompanies } from "@/lib/data-loader";
import Directory from "@/components/directory";

export default async function Page() {
  return <Directory companies={await loadCompanies()} />;
}
