import { createContext, useContext } from "react";

export const AdminPreviewContext = createContext({ preview: false });
export const useAdminPreview = () => useContext(AdminPreviewContext);
