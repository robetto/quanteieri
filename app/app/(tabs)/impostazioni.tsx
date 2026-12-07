import { router } from 'expo-router';
import { useState } from 'react';
import { logout } from '../../lib/api';
import { Button, Panel, Screen, Txt } from '../../lib/ui';
import { useSession } from '../../lib/useSession';

export default function Settings() {
  const user = useSession();
  const [error, setError] = useState(false);
  const registered = user && !user.isAnonymous;

  return (
    <Screen title="Impostazioni" scroll>
      <Panel>
        <Txt variant="heading" accessibilityRole="header">Account</Txt>
        {registered ? (
          <>
            <Txt>{user.email}</Txt>
            <Button
              label="Esci"
              onPress={() => {
                setError(false);
                logout().catch(() => setError(true));
              }}
            />
          </>
        ) : (
          <>
            <Txt variant="soft">
              Stai usando l'app come ospite. Crea un account per ritrovare il calendario su altri dispositivi.
            </Txt>
            <Button label="Crea un account" variant="primary" onPress={() => router.push('/registrati')} />
            <Button label="Accedi" onPress={() => router.push('/accedi')} />
          </>
        )}
        {error && <Txt variant="error" accessibilityRole="alert">Impossibile raggiungere il server.</Txt>}
      </Panel>
      <Panel>
        <Txt variant="soft">Temi e altre impostazioni arrivano più avanti.</Txt>
      </Panel>
    </Screen>
  );
}
