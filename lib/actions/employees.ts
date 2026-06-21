"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission, requireUser, getEmployeeId } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { assertValid, employeeSchema } from "@/lib/schemas";
import { ensureRoleUser } from "@/lib/actions/_users";
import { rupeesToPaise } from "@/lib/utils";
import { formError, type FormState } from "@/lib/form";

export async function createEmployee(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("employees", "create");
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(employeeSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  let employeeId: string;
  try {
    const user = await ensureRoleUser({ academyId, name: v.name, email: v.email, role: "EMPLOYEE" });
    const emp = await prisma.employee.create({
      data: { academyId, userId: user.id, designation: v.designation, department: v.department ?? null, phone: v.phone ?? null, salaryMinor: rupeesToPaise(v.salary) },
    });
    employeeId = emp.id;
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Could not create employee");
  }
  await audit({ academyId, actorId: actor.id, action: "create", entity: "Employee", entityId: employeeId, detail: v.name });
  revalidatePath("/admin/employees");
  redirect(`/admin/employees/${employeeId}`);
}

export async function updateEmployee(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("employees", "edit");
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(employeeSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  const emp = await prisma.employee.findUnique({ where: { id }, select: { userId: true } });
  if (!emp) return formError("Employee not found");
  await prisma.$transaction([
    prisma.user.update({ where: { id: emp.userId }, data: { name: v.name } }),
    prisma.employee.update({ where: { id }, data: { designation: v.designation, department: v.department ?? null, phone: v.phone ?? null, salaryMinor: rupeesToPaise(v.salary) } }),
  ]);
  await audit({ academyId, actorId: actor.id, action: "update", entity: "Employee", entityId: id });
  revalidatePath(`/admin/employees/${id}`);
  redirect(`/admin/employees/${id}`);
}

export async function deleteEmployee(id: string) {
  const actor = await requirePermission("employees", "delete");
  const academyId = await getAcademyId();
  const emp = await prisma.employee.findUnique({ where: { id }, select: { userId: true } });
  if (emp) await prisma.user.delete({ where: { id: emp.userId } });
  await audit({ academyId, actorId: actor.id, action: "delete", entity: "Employee", entityId: id });
  revalidatePath("/admin/employees");
  redirect("/admin/employees");
}

// --- Tasks (admin assigns) ---
export async function createTask(employeeId: string, formData: FormData) {
  await requirePermission("employees", "edit");
  const academyId = await getAcademyId();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const dueRaw = String(formData.get("dueDate") ?? "");
  await prisma.task.create({
    data: { academyId, employeeId, title, priority: String(formData.get("priority") ?? "MEDIUM"), dueDate: dueRaw ? new Date(dueRaw) : null },
  });
  revalidatePath(`/admin/employees/${employeeId}`);
}

export async function setTaskStatus(taskId: string, status: string) {
  const user = await requireUser();
  await prisma.task.update({ where: { id: taskId }, data: { status: status as never } });
  // Refresh both admin & employee views.
  revalidatePath("/employee/tasks");
  const empId = await getEmployeeId(user.id);
  if (empId) revalidatePath(`/admin/employees/${empId}`);
}

// --- Leaves ---
export async function requestLeave(formData: FormData) {
  const user = await requireUser();
  const academyId = await getAcademyId();
  const employeeId = await getEmployeeId(user.id);
  if (!employeeId) return;
  const from = String(formData.get("fromDate") ?? "");
  const to = String(formData.get("toDate") ?? "");
  if (!from || !to) return;
  await prisma.leave.create({
    data: { academyId, employeeId, fromDate: new Date(from), toDate: new Date(to), reason: String(formData.get("reason") ?? "") || null },
  });
  revalidatePath("/employee/leaves");
}

export async function setLeaveStatus(leaveId: string, status: string) {
  const actor = await requirePermission("employees", "edit");
  const leave = await prisma.leave.update({ where: { id: leaveId }, data: { status: status as never, approverId: actor.id } });
  revalidatePath(`/admin/employees/${leave.employeeId}`);
  revalidatePath("/employee/leaves");
}
