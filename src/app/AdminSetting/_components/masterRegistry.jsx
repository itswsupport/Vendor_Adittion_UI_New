import { Building2, Factory, Layers, Boxes, BadgeCheck, UserCog } from "lucide-react";
import CompanyMasterPanel from "./CompanyMasterPanel";
import PlantMasterPanel from "./PlantMasterPanel";
import CategoryMasterPanel from "./CategoryMasterPanel";
import SubCategoryMasterPanel from "./SubCategoryMasterPanel";
import RoleMasterPanel from "./RoleMasterPanel";
import LoginAccessPanel from "./LoginAccessPanel";

/**
 * Every master on the Admin Setting page: its card, its URL and the screen behind it.
 *
 * One list read by two places — the Admin Setting page turns it into cards, and
 * AdminSetting/[master]/page.jsx looks the URL segment up here to decide what to render.
 * `key` is the URL segment (/AdminSetting/<key>); `title` is the card and page heading.
 */
export const MASTERS = [
  { key: "company", title: "Company Master", icon: <Building2 className="w-8 h-8" />, Panel: CompanyMasterPanel },
  { key: "plant", title: "Plant Master", icon: <Factory className="w-8 h-8" />, Panel: PlantMasterPanel },
  { key: "category", title: "Category Master", icon: <Layers className="w-8 h-8" />, Panel: CategoryMasterPanel },
  { key: "subcategory", title: "Sub Category Master", icon: <Boxes className="w-8 h-8" />, Panel: SubCategoryMasterPanel },
  { key: "role", title: "Role Master", icon: <BadgeCheck className="w-8 h-8" />, Panel: RoleMasterPanel },
  { key: "loginaccess", title: "Login Access", icon: <UserCog className="w-8 h-8" />, Panel: LoginAccessPanel },
];

/** One master by its URL segment, or undefined. */
export const findMaster = (key) => MASTERS.find((m) => m.key === key);
