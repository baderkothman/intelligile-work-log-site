import { Box, Button, Typography } from '@mui/material';

export default function NotFound() {
  return <Box component="main" sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3, bgcolor: 'background.default', textAlign: 'center' }}>
    <Box>
      {/* Colour logo on light; the white logo on dark, where the deep-teal wordmark would disappear. */}
      <Box component="img" src="/brand/intelligile-logo.png" alt="Intelligile" width={1055} height={424} sx={{ display: 'block', width: 180, height: 'auto', mx: 'auto', mb: 4, 'html.dark &': { display: 'none' } }} />
      <Box component="img" src="/brand/intelligile-logo-white.png" alt="Intelligile" width={1055} height={424} sx={{ display: 'none', width: 180, height: 'auto', mx: 'auto', mb: 4, 'html.dark &': { display: 'block' } }} />
      <Typography variant="h4" component="h1">This page doesn’t exist</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>The link may be mistyped, or the date in it isn’t valid.</Typography>
      <Button variant="contained" href="/">Go to your overview</Button>
    </Box>
  </Box>;
}
