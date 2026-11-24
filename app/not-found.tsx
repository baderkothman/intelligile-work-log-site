import { Box, Button, Typography } from '@mui/material';

export default function NotFound() {
  return <Box component="main" sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3, bgcolor: 'background.default', textAlign: 'center' }}>
    <Box>
      <Typography variant="overline" color="text.secondary">404</Typography>
      <Typography variant="h4" component="h1">This page doesn’t exist</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>The link may be mistyped, or the date in it isn’t valid.</Typography>
      <Button variant="contained" href="/">Go to your overview</Button>
    </Box>
  </Box>;
}
