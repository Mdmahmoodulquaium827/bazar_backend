import request from "supertest";
import app from "../../src/app.js";
import { User } from "../../src/models/User.model.js";
import { AuditLog } from "../../src/models/AuditLog.model.js";
import {
  resolveUserRole,
  canManageUserRole,
} from "../../src/policies/abac.policy.js";

describe("ABAC Role Hierarchy & Isolation", () => {
  let superAdmin;
  let subAdmin1;
  let subAdmin2;
  let manager;
  let staff1;
  let staff2;
  let employee;
  let customer;

  beforeEach(async () => {
    [superAdmin, subAdmin1, subAdmin2, manager, staff1, staff2, employee, customer] =
      await Promise.all([
        User.create({
          firebaseUid: "test-super-uid",
          name: "Super Admin",
          email: "super@example.com",
          role: "super_admin",
        }),
        User.create({
          firebaseUid: "test-sub-uid",
          name: "Sub Admin One",
          email: "sub@example.com",
          role: "sub_admin",
        }),
        User.create({
          firebaseUid: "test-sub2-uid",
          name: "Sub Admin Two",
          email: "sub2@example.com",
          role: "sub_admin",
        }),
        User.create({
          firebaseUid: "test-manager-uid",
          name: "Manager User",
          email: "manager@example.com",
          role: "manager",
        }),
        User.create({
          firebaseUid: "test-staff-uid",
          name: "Staff One",
          email: "staff@example.com",
          role: "staff",
        }),
        User.create({
          firebaseUid: "test-staff2-uid",
          name: "Staff Two",
          email: "staff2@example.com",
          role: "staff",
        }),
        User.create({
          firebaseUid: "test-employee-uid",
          name: "Employee One",
          email: "employee@example.com",
          role: "employee",
        }),
        User.create({
          firebaseUid: "test-customer-uid",
          name: "Customer One",
          email: "customer@example.com",
          role: "customer",
        }),
      ]);
  });

  test("Super Admin can view all profiles", async () => {
    const res = await request(app)
      .get("/api/admin/staff")
      .set("Authorization", "Bearer test-token-super");

    expect(res.status).toBe(200);
    const emails = res.body.data.map((u) => u.email);
    expect(emails).toEqual(
      expect.arrayContaining([
        "super@example.com",
        "sub@example.com",
        "sub2@example.com",
        "manager@example.com",
        "staff@example.com",
        "staff2@example.com",
        "employee@example.com",
        "customer@example.com",
      ])
    );
  });

  test("Sub Admin cannot see Super Admin or another Sub Admin", async () => {
    const listRes = await request(app)
      .get("/api/admin/staff")
      .set("Authorization", "Bearer test-token-sub");

    expect(listRes.status).toBe(200);
    const emails = listRes.body.data.map((u) => u.email);
    expect(emails).toContain("sub@example.com"); // self
    expect(emails).toContain("manager@example.com");
    expect(emails).toContain("staff@example.com");
    expect(emails).toContain("employee@example.com");
    expect(emails).toContain("customer@example.com");
    expect(emails).not.toContain("super@example.com");
    expect(emails).not.toContain("sub2@example.com");

    // Direct profile fetch blocked with 403
    const fetchSuper = await request(app)
      .get(`/api/admin/customers/${superAdmin._id}`)
      .set("Authorization", "Bearer test-token-sub");
    expect(fetchSuper.status).toBe(403);

    const fetchPeer = await request(app)
      .get(`/api/admin/customers/${subAdmin2._id}`)
      .set("Authorization", "Bearer test-token-sub");
    expect(fetchPeer.status).toBe(403);
  });

  test("Staff cannot see another Staff profile or higher ranks", async () => {
    const res = await request(app)
      .get("/api/admin/customers")
      .set("Authorization", "Bearer test-token-staff");

    expect(res.status).toBe(200);
    const emails = res.body.data.map((u) => u.email);
    expect(emails).toContain("employee@example.com");
    expect(emails).toContain("customer@example.com");
    expect(emails).not.toContain("staff2@example.com");
    expect(emails).not.toContain("manager@example.com");
    expect(emails).not.toContain("sub@example.com");
    expect(emails).not.toContain("super@example.com");

    const fetchPeer = await request(app)
      .get(`/api/admin/customers/${staff2._id}`)
      .set("Authorization", "Bearer test-token-staff");
    expect(fetchPeer.status).toBe(403);
  });

  test("Role promotion & demotion rules enforced strictly", async () => {
    // Sub Admin CAN promote customer -> staff and remove staff -> customer
    const promoteStaff = await request(app)
      .patch(`/api/admin/customers/${customer._id}/role`)
      .set("Authorization", "Bearer test-token-sub")
      .send({ role: "staff" });
    expect(promoteStaff.status).toBe(200);
    expect(promoteStaff.body.data.role).toBe("staff");

    const removeStaff = await request(app)
      .patch(`/api/admin/customers/${staff1._id}/role`)
      .set("Authorization", "Bearer test-token-sub")
      .send({ role: "customer" });
    expect(removeStaff.status).toBe(200);
    expect(removeStaff.body.data.role).toBe("customer");

    // Sub Admin CANNOT promote anyone to sub_admin or super_admin
    const badPromoteSub = await request(app)
      .patch(`/api/admin/customers/${employee._id}/role`)
      .set("Authorization", "Bearer test-token-sub")
      .send({ role: "sub_admin" });
    expect(badPromoteSub.status).toBe(403);

    // Sub Admin CANNOT demote Super Admin or peer Sub Admin
    const badDemoteSuper = await request(app)
      .patch(`/api/admin/customers/${superAdmin._id}/role`)
      .set("Authorization", "Bearer test-token-sub")
      .send({ role: "customer" });
    expect(badDemoteSuper.status).toBe(403);

    const badDemotePeer = await request(app)
      .patch(`/api/admin/customers/${subAdmin2._id}/role`)
      .set("Authorization", "Bearer test-token-sub")
      .send({ role: "staff" });
    expect(badDemotePeer.status).toBe(403);

    // Staff & Employee CANNOT access staff management or promote anyone
    const staffManage = await request(app)
      .patch(`/api/admin/customers/${employee._id}/role`)
      .set("Authorization", "Bearer test-token-staff")
      .send({ role: "manager" });
    expect(staffManage.status).toBe(403);

    const empStaffPage = await request(app)
      .get("/api/admin/staff")
      .set("Authorization", "Bearer test-token-employee");
    expect(empStaffPage.status).toBe(403);

    // Super Admin CAN promote manager -> sub_admin and remove sub_admin -> customer
    const superPromote = await request(app)
      .patch(`/api/admin/customers/${manager._id}/role`)
      .set("Authorization", "Bearer test-token-super")
      .send({ role: "sub_admin" });
    expect(superPromote.status).toBe(200);
    expect(superPromote.body.data.role).toBe("sub_admin");
  });

  test("Only Super Admin and Sub Admin can add products and view analytics", async () => {
    const newProduct = {
      title: "ABAC Test Jacket",
      slug: "abac-test-jacket",
      description: "Testing ABAC product creation",
      category: "mens-shirts",
      brand: "BAZAR",
      price: 45,
      stock: 15,
      thumbnail: "https://example.com/jacket.jpg",
    };

    const subCreate = await request(app)
      .post("/api/products")
      .set("Authorization", "Bearer test-token-sub")
      .send(newProduct);
    expect(subCreate.status).toBe(201);

    const staffCreate = await request(app)
      .post("/api/products")
      .set("Authorization", "Bearer test-token-staff")
      .send({ ...newProduct, slug: "abac-test-jacket-2" });
    expect(staffCreate.status).toBe(403);

    const mgrCreate = await request(app)
      .post("/api/products")
      .set("Authorization", "Bearer test-token-manager")
      .send({ ...newProduct, slug: "abac-test-jacket-3" });
    expect(mgrCreate.status).toBe(403);

    // Analytics
    const superAnalytics = await request(app)
      .get("/api/admin/analytics")
      .set("Authorization", "Bearer test-token-super");
    expect(superAnalytics.status).toBe(200);

    const subAnalytics = await request(app)
      .get("/api/admin/analytics")
      .set("Authorization", "Bearer test-token-sub");
    expect(subAnalytics.status).toBe(200);

    const mgrAnalytics = await request(app)
      .get("/api/admin/analytics")
      .set("Authorization", "Bearer test-token-manager");
    expect(mgrAnalytics.status).toBe(403);

    const staffAnalytics = await request(app)
      .get("/api/admin/analytics")
      .set("Authorization", "Bearer test-token-staff");
    expect(staffAnalytics.status).toBe(403);

    const empAnalytics = await request(app)
      .get("/api/admin/analytics")
      .set("Authorization", "Bearer test-token-employee");
    expect(empAnalytics.status).toBe(403);
  });

  test("Sub Admin cannot see Super Admin audit logs", async () => {
    await AuditLog.create([
      {
        actorId: superAdmin._id,
        actorName: "Super Admin",
        actorEmail: superAdmin.email,
        action: "admin.bootstrapped",
        targetType: "user",
        details: "Super admin event",
      },
      {
        actorId: subAdmin1._id,
        actorName: "Sub Admin One",
        actorEmail: subAdmin1.email,
        action: "order.status_updated",
        targetType: "order",
        details: "Sub admin event",
      },
    ]);

    const subAudit = await request(app)
      .get("/api/admin/audit")
      .set("Authorization", "Bearer test-token-sub");
    expect(subAudit.status).toBe(200);
    const details = subAudit.body.data.map((l) => l.details);
    expect(details).toContain("Sub admin event");
    expect(details).not.toContain("Super admin event");
  });

  test("Permanent Super Admin email always resolves to super_admin and cannot be modified", () => {
    expect(
      resolveUserRole({ email: "quaium827@gmail.com", role: "customer" })
    ).toBe("super_admin");
    expect(
      resolveUserRole({ email: "QUAIUM827@GMAIL.COM", role: "admin" })
    ).toBe("super_admin");

    const check = canManageUserRole(
      { _id: "actor-1", role: "super_admin", email: "other@example.com" },
      { _id: "target-1", role: "customer", email: "quaium827@gmail.com" },
      "customer"
    );
    expect(check.allowed).toBe(false);
    expect(check.reason).toMatch(/Permanent Super Admin/i);
  });

  test("Approval queue blocks new login until Super Admin approves and assigns role", async () => {
    // Customer submits access request
    const reqRes = await request(app)
      .post("/api/admin/access-request")
      .set("Authorization", "Bearer test-token-customer");
    expect(reqRes.status).toBe(200);
    expect(reqRes.body.data.sadminAccessStatus).toBe("pending");
    expect(reqRes.body.data.permissions.canAccessPanel).toBe(false);

    // Still blocked from panel APIs while pending
    const blockedOrders = await request(app)
      .get("/api/admin/orders")
      .set("Authorization", "Bearer test-token-customer");
    expect(blockedOrders.status).toBe(403);

    // Super Admin sees pending request
    const listRes = await request(app)
      .get("/api/admin/access-requests")
      .set("Authorization", "Bearer test-token-super");
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.map((u) => u.email)).toContain("customer@example.com");

    // Super Admin approves as staff
    const approveRes = await request(app)
      .post(`/api/admin/access-requests/${customer._id}/approve`)
      .set("Authorization", "Bearer test-token-super")
      .send({ role: "staff" });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.role).toBe("staff");
    expect(approveRes.body.data.sadminAccessStatus).toBe("approved");

    // Now allowed into orders, still blocked from analytics
    const allowedOrders = await request(app)
      .get("/api/admin/orders")
      .set("Authorization", "Bearer test-token-customer");
    expect(allowedOrders.status).toBe(200);

    const blockedAnalytics = await request(app)
      .get("/api/admin/analytics")
      .set("Authorization", "Bearer test-token-customer");
    expect(blockedAnalytics.status).toBe(403);

    // Rejecting a pending user keeps them blocked
    const rejectRes = await request(app)
      .post(`/api/admin/access-requests/${employee._id}/reject`)
      .set("Authorization", "Bearer test-token-super");
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.sadminAccessStatus).toBe("rejected");

    const blockedEmp = await request(app)
      .get("/api/admin/orders")
      .set("Authorization", "Bearer test-token-employee");
    expect(blockedEmp.status).toBe(403);
  });
});
