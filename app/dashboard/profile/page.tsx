import { ProfileForm } from '~/components/common/profile-form';

const ProfilePage = () => {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Profil</h1>
        <p className="text-muted-foreground mt-2 text-sm">Kelola informasi profil kamu untuk personalisasi CV.</p>
      </div>

      <ProfileForm />
    </div>
  );
};

export default ProfilePage;
