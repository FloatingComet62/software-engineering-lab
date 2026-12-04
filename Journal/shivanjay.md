# Shivanjay

- Area · Authentication and client–server communication
- Roll number · 1024240074

## Reconstructed weekly timeline

The entries below are retrospective role assignments from the existing code.
The source links show where the code came from.

### 2026-08-21 to 2026-08-27

- Wire Better Auth into the backend and add the signup client. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/d3dc0f2e488538112952fc4abef14f07c8a6c33b>)

### 2026-08-28 to 2026-09-03

- Add auth migration, configuration, request errors, and session helpers. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/be091d2fac0396fdef0302f1fffd102266530d68>)

### 2026-09-04 to 2026-09-10

- Document the REST and socket contract and configure backend tooling. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/be091d2fac0396fdef0302f1fffd102266530d68>)

### 2026-09-11 to 2026-09-17

- Add the browser API and Socket.IO clients. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/437f7ce9def6b1eb09320434397f3caf361ee08b>)

### 2026-09-18 to 2026-09-24

- Bring the login route into the merged frontend. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/a4f992d35e6219745e2e19e73448b1ddb34a19f7>)

### 2026-09-25 to 2026-10-01

- Define client race events and socket handling. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/fd282b2b470f948cde8c3081090717bd68927448>)

### 2026-10-09 to 2026-10-15

- Expose rating-aware profile and socket payloads. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/23a400a6a84c70bc7f6283d668b608ac0a96bd36>)

### 2026-10-16 to 2026-10-22

- Configure auth storage and origins for deployment. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/74e50fcc215f0eca7f60163050526693420eb64f>)

### 2026-10-23 to 2026-10-29

- Point browser API and auth clients to the same origin. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/f9dbf115b412618bfad067d96c288ba341db4368>)

### 2026-11-06 to 2026-11-12

- Connect matchmaking to the Socket.IO and client event contracts. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/c7ac58c16943d74d14cfb02e93a0f1213128233c>)

### 2026-11-13 to 2026-11-19

- Share login and signup form behavior across both routes. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/c7ac58c16943d74d14cfb02e93a0f1213128233c>)

### 2026-11-20 to 2026-11-26

- Configure Google sign-in and expose provider availability. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/517678efbd4729fab55b252d88a05c8edd19c5e5>)

### 2026-11-27 to 2026-12-03

- Connect conditional Google sign-in to login and signup. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/358da54a1bbb061e39bbd575ed2382a586e6047a>)
- Update authenticated profile and public room API calls. [Source snapshot](<https://github.com/FloatingComet62/software-engineering-lab/commit/0db658c1a5414c2e8633e6024fcd1de00d8674b3>)

## Recorded contributions


### 2026-08-21 to 2026-08-27

- 2026-08-24 — Built the initial profile page. [Commit `9db2e61`](<https://github.com/FloatingComet62/software-engineering-lab/commit/9db2e61a7a582abea4daec27a2f17aa0c4ebf1ae>)
- 2026-08-26 — Updated the original contributor journal. [Commit `a4b94df`](<https://github.com/FloatingComet62/software-engineering-lab/commit/a4b94dfa9c91c76e136b5b3f82c2b12e4a6bfb2f>)
- 2026-08-26 — Implemented lobby CRUD and the associated backend configuration. [Commit `fae2270`](<https://github.com/FloatingComet62/software-engineering-lab/commit/fae22703a4ea1021c30376d6d875d02758ed2ccc>)

### 2026-09-04 to 2026-09-10

- 2026-09-08 — Integrated the authentication provider and connected the frontend auth client. [Commit `9ec8674`](<https://github.com/FloatingComet62/software-engineering-lab/commit/9ec86747c2cc24609d00c901d65ae741ed150b18>)

## December follow-up plan

These entries are planned tasks as of 4 December 2026.

- **5–10 December** · Verify email/password and Google sign-in in local and Compose environments.
- **11–17 December** · Check session handling across reloads, socket reconnections, and sign-out.
- **18–24 December** · Review guest and signed-in error paths for room entry and daily submissions.
- **25–31 December** · Record the supported redirect URIs and authentication test results.
