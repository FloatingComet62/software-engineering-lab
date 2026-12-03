import AuthForm from "@/components/auth-form";

export default async function SignUpPage({
  searchParams,
}: PageProps<"/signup">) {
  const { next, error } = await searchParams;
  return <AuthForm signup next={next} oauthError={Boolean(error)} />;
}
