"use client";

import { Alert, Box, Button, Card, CardContent, TextField, Typography } from "@mui/material";
import { useLogin } from "@refinedev/core";
import { useState } from "react";

export default function SignInForm({ ready }: { ready: boolean }) {
  const { mutate: signIn, isLoading } = useLogin<{ password: string }>();
  const [password, setPassword] = useState("");

  return (
    <Box
      component="main"
      sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}
    >
      <Card sx={{ width: "100%", maxWidth: 400, m: 2 }}>
        <CardContent
          component="form"
          onSubmit={(event: React.FormEvent) => {
            event.preventDefault();
            signIn({ password });
          }}
          sx={{ display: "flex", flexDirection: "column", gap: 2, p: 3 }}
        >
          <Typography variant="h5" component="h1" fontWeight="bold">
            InvoiceHub
          </Typography>
          {ready ? (
            <Typography>Only the owner of this app can see its invoices.</Typography>
          ) : (
            <Alert severity="warning">
              Sign-in is not set up yet, so the app is closed. The README explains how to set it up.
            </Alert>
          )}
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={!ready}
            autoFocus
            required
            fullWidth
          />
          <Button type="submit" variant="contained" disabled={!ready || isLoading}>
            Sign in
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}
