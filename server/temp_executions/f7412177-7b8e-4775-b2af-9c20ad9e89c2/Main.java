import java.util.*;
public class Main {
public static String reverseString(String str) {
    String reversed = "";
    for (int i = str.length(); i >= 0; i--) {
        reversed += str.charAt(i);
    }
    return reversed;
}
public static void main(String[] args) {
Scanner sc = new Scanner(System.in);
String input = sc.nextLine();
System.out.println(reverseString(input));
}
}