import Link from 'next/link';
import { ProfileForm } from '~/components/common/profile-form';
import { buttonVariants } from '~/components/ui/button';

// `profile/upload` parses an existing CV into the profile fields, so it belongs
// next to the form it fills. Without this link the route was only reachable by
// typing the URL, even though the landing copy and SPEC both promise it.
const ProfilePage = () => {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Profil</h1>

          <p className="text-muted-foreground mt-2 text-sm">
            Kelola informasi profil kamu untuk personalisasi CV.
          </p>
        </div>

        <Link
          href="/dashboard/profile/upload"
          data-testid="profile-upload-link"
          className={buttonVariants({ variant: 'outline', size: 'sm', className: 'min-h-11' })}
        >
          Upload CV
        </Link>
      </div>

      <ProfileForm />
    </>
  );
};

export default ProfilePage;
