import { Link } from "expo-router";
import { Text, View } from "react-native";

const Login = () => {
    return (
        <View className="flex-1 items-center justify-center bg-background">
            <Text className="text-xl font-bold text-success">
                Login
                <Link href="/" className="bg-primary color-white p-5">Home</Link>
            </Text>
        </View>
    );
};

export default Login;