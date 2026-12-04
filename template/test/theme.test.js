// The theme's shared checks. This tool's own tests go in other files beside this one.
import { shellTests } from 'pegasus-website-theme/shell-test';

shellTests(new URL('..', import.meta.url));
