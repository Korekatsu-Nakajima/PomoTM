export async function linkCredentialWithoutChangingUid<TCredential>(options: {
  authenticatedUid: string;
  authenticatedEmail: string | null;
  credentialEmail: string;
  credential: TCredential;
  link: (credential: TCredential) => Promise<{ user: { uid: string } }>;
}): Promise<void> {
  if (!options.authenticatedEmail
    || options.authenticatedEmail.trim().toLowerCase() !== options.credentialEmail.trim().toLowerCase()) {
    throw new Error("Provider credential email does not match the reauthenticated account.");
  }
  const result = await options.link(options.credential);
  if (result.user.uid !== options.authenticatedUid) {
    throw new Error("Provider linking changed the authenticated Firebase UID.");
  }
}
