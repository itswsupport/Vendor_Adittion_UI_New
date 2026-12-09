# REPL VAS — Vendor Addition System (Next.js)

Next.js conversion of the JSP app `VA-UI/ui-vas/ui-vas`, built on the same stack and
folder structure as `EmployeeOnbordingUi`.

- **Backend:** Spring Boot `vendor-addition` (port 8093, context path `/vendor/`)
- **App URL:** `http://localhost:3000/vas/`
- **API:** browser calls `/vas/api/<endpoint>`, which `next.config.mjs` proxies to `<BACKEND_URL>/vendor/<endpoint>`

## Run

```powershell
npm install
npm run dev       
 # http://localhost:3000/vas/Login/
```

Local settings live in `.env.local` (see `.env.example`).

## Approval flow (from backend `Vendor_Approval_Flow.txt`)

Employee submits → **L1 Category Head** → **L3 Higher Authority** → **L4 Budget Controller**
(enters Vendor Code / Customer Code, final). L2 Sourcing Head was removed from the flow
but its screens still exist. Status codes: `0` pending, `1` approved, `2` rejected.

## Folder structure

```
src/
  app/                         Routes (one folder = one URL)
    layout.js, providers.jsx   Root layout: Exo font, AuthProvider, sidebar, protected layout
    page.js                    "/"  → redirects to the user's dashboard
    Login/                     Local login (NEXT_PUBLIC_LOGIN_MODE=local)
    login_check/               Portal hand-off  ?emp_code=   (was login_check.jsp)
    access-denied/
    User/                      Requester screens (everyone)
    CategoryHead/  SourcingHead/  HigherAuthority/  BudgetController/   Approver screens
    AdminSetting/              Masters + reporting levels (ADMIN)
    VendorReports/             Reports (all roles except EMPLOYEE)
  components/
    app-sidebar.jsx            Sidebar (was links/siderBar.jsp + loginData())
    ProtectedLayout.jsx        Header, sidebar, login + role guard
    ui/                        shadcn components
    ui/common/                 DataTable, PageTitle, Label, FormActions, DocumentTile, ...
  config/   api.js, auth.js    API base URL, login mode, portal URLs
  context/  AuthContext.js     Login / logout / session (was login_check.jsp, sessionLogin.jsp)
  lib/      api.js             fetch helpers: apiGet, apiPost, apiPostForm, apiPutForm
            permissions.js     Roles, approval levels, dashboard + sidebar rules
            urlCrypto.js       Encrypts ?id= in URLs
  services/                    One file per area — every backend call lives here
    vendorRequestService.js    employee/pending/list, vendorDetailsById, employeeReq/*, exitingVendor/save, download/file
    approvalService.js         category_head/pending|reject/list, */save, exiting/list, budget_controller/exiting/save
    masterService.js           employee/*, category/*, subCategory/*
    settingService.js          roleMaster/*, loginAccess/*, levelMaster/list, reportingLevel/*
    reportService.js           reports/list
  utils/    dateUtils.js       regDate "YYYY-MM-DD", regTime "hh:mm A" (same as the JSP's moment())
```

## JSP → Next.js page map

| JSP | Route |
|---|---|
| login_check.jsp | `/login_check` (portal), `/Login` (local) |
| access_denied.jsp | `/access-denied` |
| user/user_dashboard.jsp | `/User` |
| user/vendor_req_form.jsp | `/User` (Send Request card, form opens below the cards) |
| user/user_pending_list.jsp | `/User` (Pending Request card) |
| user/user_rejected_list.jsp | `/User` (Rejected Request card) |
| user/user_exiting_vendor_list.jsp | `/User/ExistingVendorRequest` |
| user/vendor_form_view.jsp | `/User/VendorView?id=` |
| user/user_reject_vendor_view.jsp, vendor_form.jsp | `/User/EditRequest?id=` |
| user/user_exiting_vendor_view.jsp, vendor_exiting_view.jsp | `/User/ExistingVendorView?id=` |
| category_head/category_head_dashboard.jsp | `/CategoryHead` |
| category_head/ct_vendor_form_view.jsp | `/CategoryHead/VendorView?id=` |
| sourcing_head/sourcing_head_dashboard.jsp | `/SourcingHead` |
| sourcing_head/sourcing_vendor_form_view.jsp | `/SourcingHead/VendorView?id=` |
| higher_auth/higher_auth_dashboard.jsp | `/HigherAuthority` |
| higher_auth/higher_auth_vendor_form_view.jsp | `/HigherAuthority/VendorView?id=` |
| budget_controller/budget_controller_dashboard.jsp | `/BudgetController` |
| budget_controller/budget_controller_vendor_form_view.jsp | `/BudgetController/VendorView?id=` |
| budget_controller/bc_vendor_exiting_view.jsp | `/BudgetController/ExistingVendorView?id=` |
| setting/adminSetting.jsp, modalSetting.jsp | `/AdminSetting` |
| setting/vendor_reports.jsp | `/VendorReports` |
| setting/vendor_form_view.jsp | `/VendorReports/VendorView?id=` |

The JSP passed the selected record through `localStorage.vendor_id`. Here it is an
encrypted `?id=` query parameter (`buildUrl` / `getParam` in `lib/urlCrypto.js`), so a
page can be refreshed or bookmarked.

## Roles (exact backend spelling)

`EMPLOYEE`, `MD`, `ADMIN`, `CATEGOEY-HEAD` (typo is the backend's), `SOURCING-HEAD`,
`HIGHER-AUTHORITY`, `BUDGET-CONTROLLER`, `UNAUTHORISED`.

==============================================================================
role_status=> 1 =>active ,0=>inactive 
SELECT * FROM db_ems.vas_role_master;
==============================================================================

SELECT * FROM db_ems.vas_approval_action_grid (all the request related history store here only .)


1.approval_action=11-> ->user send request.
2.approval_action=>-1 => resubmited rejected  request.
3.approval_action=>12 =>resubmited for hiring approver 

==========================================================================================================================
