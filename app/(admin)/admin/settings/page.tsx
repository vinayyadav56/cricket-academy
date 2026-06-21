import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { updateAcademy } from "@/lib/actions/settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requirePermission("settings", "view");
  const academyId = await getAcademyId();
  const academy = await prisma.academy.findUnique({ where: { id: academyId } });

  const field = (name: string, label: string, value: string | null | undefined, type = "text") => (
    <div><label className="lbl">{label}</label><input name={name} type={type} defaultValue={value ?? ""} className="field" /></div>
  );

  return (
    <div className="max-w-2xl">
      <PageHeader title="Academy Settings" subtitle="Branding and contact details shown on the public website" />
      <Card>
        <SectionTitle>General</SectionTitle>
        <form action={updateAcademy} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {field("name", "Academy Name", academy?.name)}
            {field("tagline", "Tagline", academy?.tagline)}
            {field("phone", "Phone", academy?.phone)}
            {field("email", "Email", academy?.email, "email")}
            {field("city", "City", academy?.city)}
            {field("state", "State", academy?.state)}
          </div>
          {field("address", "Address", academy?.address)}
          <SubmitButton>Save Settings</SubmitButton>
        </form>
      </Card>

      <Card className="mt-6">
        <SectionTitle>Integrations</SectionTitle>
        <p className="text-sm text-muted">
          Storage, email, SMS, WhatsApp and payments use swappable drivers configured via environment variables
          (currently safe stubs). Set <code>STORAGE_DRIVER</code>, <code>EMAIL_DRIVER</code>, <code>WHATSAPP_DRIVER</code>,
          <code> PAYMENTS_DRIVER</code> and the matching API keys to go live — no code changes required.
        </p>
      </Card>
    </div>
  );
}
