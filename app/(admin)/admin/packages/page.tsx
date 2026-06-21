import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, Table, THead, TH, TR, TD, EmptyState, Badge } from "@/components/ui";
import { DeleteButton } from "@/components/delete-button";
import { PackageForm } from "@/components/fees/package-form";
import { deletePackage } from "@/lib/actions/packages";
import { formatMoney } from "@/lib/utils";
import { BILLING_CYCLE_LABELS } from "@/lib/enums";

export const metadata = { title: "Packages" };

export default async function PackagesPage() {
  await requirePermission("packages", "view");
  const academyId = await getAcademyId();
  const packages = await prisma.package.findMany({ where: { academyId }, include: { _count: { select: { enrollments: true } } }, orderBy: { priceMinor: "asc" } });

  return (
    <div>
      <PageHeader title="Fee Packages" subtitle={`${packages.length} packages`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {packages.length === 0 ? (
            <EmptyState title="No packages yet" hint="Create a fee package on the right." />
          ) : (
            <Table>
              <THead><TR><TH>Package</TH><TH>Cycle</TH><TH>Price</TH><TH>Enrolled</TH><TH></TH></TR></THead>
              <tbody>
                {packages.map((p) => (
                  <TR key={p.id}>
                    <TD className="font-medium">{p.name}{!p.isActive && <Badge tone="gray"> inactive</Badge>}</TD>
                    <TD>{BILLING_CYCLE_LABELS[p.billingCycle]}</TD>
                    <TD>{formatMoney(p.priceMinor)}</TD>
                    <TD>{p._count.enrollments}</TD>
                    <TD><DeleteButton action={deletePackage.bind(null, p.id)} iconOnly /></TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          )}
        </div>
        <Card>
          <SectionTitle>New Package</SectionTitle>
          <PackageForm />
        </Card>
      </div>
    </div>
  );
}
