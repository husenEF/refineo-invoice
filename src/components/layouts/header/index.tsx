"use client";

import { ColorModeContext } from "@contexts/color-mode";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import SmsOutlinedIcon from "@mui/icons-material/SmsOutlined";
import NotificationsOutlinedIcon from "@mui/icons-material/NotificationsOutlined";
import { Badge, Button } from "@mui/material";
import AppBar from "@mui/material/AppBar";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { useLogout } from "@refinedev/core";
import { HamburgerMenu, RefineThemedLayoutV2HeaderProps } from "@refinedev/mui";
import React, { useContext } from "react";

export const Header: React.FC<RefineThemedLayoutV2HeaderProps> = ({ sticky = true }) => {
  const { mode, setMode } = useContext(ColorModeContext);
  const { mutate: signOut, isLoading: isSigningOut } = useLogout();

  return (
    <AppBar position={sticky ? "sticky" : "relative"}>
      <Toolbar sx={{ backgroundColor: "background.paper" }}>
        <Stack direction="row" width="100%" justifyContent="flex-end" alignItems="center">
          <HamburgerMenu />
          <Stack direction="row" width="100%" justifyContent="flex-end" alignItems="center" gap={2}>
            <IconButton
              size="large"
              color="inherit"
              onClick={() => {
                setMode();
              }}
              sx={{ backgroundColor: "background.default" }}
            >
              {mode === "dark" ? <LightModeOutlined /> : <DarkModeOutlined color="primary" />}
            </IconButton>

            <IconButton
              size="large"
              aria-label="show 4 new mails"
              color="inherit"
              sx={{ backgroundColor: "background.default" }}
            >
              <Badge badgeContent={false} color="error">
                <NotificationsOutlinedIcon color="primary" />
              </Badge>
            </IconButton>
            <IconButton
              size="large"
              aria-label="show 4 new mails"
              color="inherit"
              sx={{ backgroundColor: "background.default" }}
            >
              <Badge badgeContent={false} color="error">
                <SmsOutlinedIcon color="primary" />
              </Badge>
            </IconButton>

            {/* The app has one owner and no accounts, and only the owner gets to see this. */}
            <Typography
              sx={{ display: { xs: "none", sm: "block" }, whiteSpace: "nowrap" }}
              variant="subtitle1"
              color="primary"
            >
              Signed in as owner
            </Typography>
            <Button
              onClick={() => signOut()}
              disabled={isSigningOut}
              sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
            >
              Sign out
            </Button>
          </Stack>
        </Stack>
      </Toolbar>
    </AppBar>
  );
};
