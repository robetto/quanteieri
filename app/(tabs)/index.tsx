import { Link } from "expo-router";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function App() {
  return (
    <SafeAreaView>
      <View className="flex-1 items-center justify-center bg-background">
        <Text className="text-xl font-bold text-success">
          Welcome to Nativewind!
        </Text>
        <Link href="/onboarding" className="bg-primary color-white p-5">Onboarding</Link>
        <Link href="/(auth)/login" className="bg-primary color-white p-5">Login</Link>
        <Link href="/(auth)/registrazione" className="bg-primary color-white p-5">Registrazione</Link>
        <Link href="/(tabs)/subscriptions" className="bg-primary color-white p-5">Subscriptions</Link>
        <Link href="/(tabs)/insights" className="bg-primary color-white p-5">Insights</Link>
        <Link href="/(tabs)/settings" className="bg-primary color-white p-5">Settings</Link>
        <Link href={{ pathname: "/(tabs)/subscriptions/[id]", params: { id: "1" } }} className="bg-primary color-white p-5">Subscription Detail</Link>
      </View>
    </SafeAreaView>
  );
}