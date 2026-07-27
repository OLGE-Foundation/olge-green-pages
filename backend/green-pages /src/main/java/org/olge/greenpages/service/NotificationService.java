package org.olge.greenpages.service;

import org.olge.greenpages.model.Organization;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

@Service
public class NotificationService {
    private final HttpClient httpClient = HttpClient.newHttpClient();

    @Value("${RESEND_API_KEY:}")
    private String resendApiKey;

    @Value("${NOTIFICATION_EMAIL:info@ol-ge.org}")
    private String notificationEmail;

    @Value("${NOTIFICATION_FROM:OLGE Green Pages <onboarding@resend.dev>}")
    private String notificationFrom;

    public void notifyNewSubmission(Organization organization) {
        if (resendApiKey == null || resendApiKey.isBlank()) {
            return;
        }

        try {
            String body = """
                    New OLGE Green Pages submission:

                    Name: %s
                    Website: %s
                    Email: %s
                    Phone: %s
                    Location: %s, %s
                    Organization Type: %s
                    Offering Type: %s

                    Description:
                    %s
                    """.formatted(
                    value(organization.getName()),
                    value(organization.getWebsite()),
                    value(organization.getEmail()),
                    value(organization.getPhone()),
                    value(organization.getCity()),
                    value(organization.getCountry()),
                    value(organization.getOrganizationType()),
                    value(organization.getOfferingType()),
                    value(organization.getDescription())
            );

            String json = """
                    {
                      "from": "%s",
                      "to": ["%s"],
                      "subject": "New OLGE Green Pages submission: %s",
                      "text": "%s"
                    }
                    """.formatted(
                    escape(notificationFrom),
                    escape(notificationEmail),
                    escape(value(organization.getName())),
                    escape(body)
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.resend.com/emails"))
                    .header("Authorization", "Bearer " + resendApiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            httpClient.sendAsync(request, HttpResponse.BodyHandlers.ofString());
        } catch (Exception ignored) {
            // Email must never block listing submission.
        }
    }

    private String value(String input) {
        return input == null || input.isBlank() ? "-" : input;
    }

    private String escape(String input) {
        return input.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "");
    }
}
