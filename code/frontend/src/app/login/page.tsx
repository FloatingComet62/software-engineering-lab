import AuthForm from "@/components/auth-form";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  return <AuthForm next={(await searchParams).next} />;
}
