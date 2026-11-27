import AuthForm from "@/components/auth-form";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  return <AuthForm next={next} oauthError={Boolean(error)} />;
}
