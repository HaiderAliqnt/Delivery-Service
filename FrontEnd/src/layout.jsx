import { Outlet } from "react-router-dom";

export { FETCH_URL } from "./config.js";

function Layout() {
    return (
        <>
            <Outlet />
        </>
    )
}

export default Layout;
