import { ProfileForm } from '~/components/common/profile-form';

const ProfilePage = () => {
  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Profil</h1>
        <p className="text-muted-foreground mt-2 text-sm">Kelola informasi profil kamu untuk personalisasi CV.</p>
      </div>

      <ProfileForm />
    </>
  );
};

export default ProfilePage;
