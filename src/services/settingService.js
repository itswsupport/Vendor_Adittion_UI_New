// Admin Settings — converted from setting/jsAdminSetting.jsp
// (Role Master, Login Access, Reporting Level Master tabs).
import { apiGet, apiPostForm, apiPutForm, apiPostJson, apiPutJson } from "@/lib/api";

// Role master — db_ems.vas_role_master (new backend).
// GET  /roles        -> [{ id, name, description, status, builtIn }]
// POST /roles        { name, description }          (saved Active; name stored upper-case)
// PUT  /roles/{id}   { name, description, status }  (built-in roles cannot be renamed)
export const getRoleMasterList = () => apiGet("roles");
export const saveRole = (data) => apiPostJson("roles", data);
export const updateRole = (id, data) => apiPutJson(`roles/${id}`, data);

// Level master (dropdown for reporting levels)
export const getLevelMasterList = () => apiGet("levelMaster/list");

// Login access — db_ems.vas_user_role_access (new backend).
// ONE row per employee + role; companies / plants / categories / sub categories stored
// comma-separated in it.
// GET  /login-access       -> [{ id, empCode, employeeName, companyIds[], companyNames[], plantIds[], plantCodes[],
//                               roleId, roleName, categoryIds[], categoryNames[], subCategoryIds[],
//                               subCategoryNames[], status }]
// POST /login-access       { companyIds[], plantIds[], empCode, roleId, categoryIds[], subCategoryIds[] }
// PUT  /login-access/{id}  { ...same, status }
export const getLoginAccessList = () => apiGet("login-access");
export const saveLoginAccess = (data) => apiPostJson("login-access", data);
export const updateLoginAccess = (id, data) => apiPutJson(`login-access/${id}`, data);

// Reporting level (who approves at which level, per category)
export const getReportingLevelList = () => apiGet("reportingLevel/list");
export const getReportingLevelById = (id) => apiGet("reportingLevelById", { id });
/** data: { authorityName, reportingLevel, levelDescription, status, categoryName, regBy, regDate, regTime } */
export const saveReportingLevel = (data) => apiPostForm("reportingLevel/save", data);
/** data: { id, authorityName, reportingLevel, levelDescription, categoryName } */
export const updateReportingLevel = (data) => apiPutForm("reportingLevel/update", data);
