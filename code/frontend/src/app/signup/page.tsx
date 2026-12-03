import AuthForm from "@/components/auth-form";

export default async function SignUpPage({
  searchParams,
}: PageProps<"/signup">) {
  return <AuthForm signup next={(await searchParams).next} />;
}
