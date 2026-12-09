// Masters — converted from master/jsMaster.jsp and the category/sub-category parts of
// setting/jsAdminSetting.jsp and user/js_user_send_request.jsp.
import { apiGet, apiPostJson, apiPutJson } from "@/lib/api";

// Employees
// GET /employees -> active employees only (emp_status = 1): [{ empCode, fullName }]
export const getEmployeeList = () => apiGet("employees");
// GET /employees/{empCode} -> { empCode, firstName, lastName, fullName, department:{id,name},
//                               designation:{id,name}, plant:{id,code,name} }
export const getEmployeeDetails = (empCode) => apiGet(`employees/${empCode}`);

// Company / plant — read only, from db_all_master.company_mst (same table as AMS).
// New backend: GET /companies -> { success, data: [{ id, companyName, companyShortName, plantCode, plantName }] }
// One row per company AND plant.
export const getCompanyList = () => apiGet("companies");

// Plants — read only, from db_all_master.plant_mst. Each plant carries its company.
// GET /plants[?companyId=] -> { success, data: [{ plantId, plantCode, plantName, companyId, companyName, state, city }] }
export const getPlantList = (companyId) => apiGet("plants", companyId ? { companyId } : {});

// Category master — db_ems.vas_category_mst (new backend).
// GET  /categories        -> [{ id, name, description, status }]
// POST /categories        { name, description, status }   (status optional, default Active)
// PUT  /categories/{id}   { name, description, status }
export const getCategoryList = () => apiGet("categories");
export const saveCategory = (data) => apiPostJson("categories", data);
export const updateCategory = (id, data) => apiPutJson(`categories/${id}`, data);

// Sub-category master — db_ems.vas_sub_category_mst (new backend).
// GET  /sub-categories        -> [{ id, categoryId, categoryName, name, status }]
// POST /sub-categories        { categoryId, name, status }   (status optional, default Active)
// PUT  /sub-categories/{id}   { categoryId, name, status }
export const getSubCategoryList = () => apiGet("sub-categories");
export const saveSubCategory = (data) => apiPostJson("sub-categories", data);
export const updateSubCategory = (id, data) => apiPutJson(`sub-categories/${id}`, data);
/** Sub-categories of one category (request form dropdown) — GET /categories/{id}/sub-categories
 *  -> [{ id, categoryId, categoryName, name, status }] */
export const getSubCategoryById = (categoryId) => apiGet(`categories/${categoryId}/sub-categories`);
