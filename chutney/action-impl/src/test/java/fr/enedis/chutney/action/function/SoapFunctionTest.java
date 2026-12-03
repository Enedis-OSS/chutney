/*
 * SPDX-FileCopyrightText: 2017-2026 Enedis
 *
 * SPDX-License-Identifier: Apache-2.0
 *
 */

package fr.enedis.chutney.action.function;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import javax.xml.parsers.DocumentBuilderFactory;
import org.junit.jupiter.api.Test;
import org.w3c.dom.Document;
import org.w3c.dom.NodeList;

class SoapFunctionTest {
    @Test
    void shouldAddUsernameTokenInSoapHeader() throws Exception {
        String envelope =
            """
            <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
                <soapenv:Header/>
                <soapenv:Body>
                    <test>Hello</test>
                </soapenv:Body>
            </soapenv:Envelope>
            """;

        String result = SoapFunction.soapInsertWSUsernameToken(
            "myUser",
            "myPassword",
            envelope
        );

        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setNamespaceAware(true);

        Document doc = factory.newDocumentBuilder()
            .parse(new ByteArrayInputStream(result.getBytes(StandardCharsets.UTF_8)));

        NodeList usernames = doc.getElementsByTagNameNS(
            "*",
            "Username"
        );

        assertEquals(1, usernames.getLength());
        assertEquals("myUser", usernames.item(0).getTextContent());
    }

    @Test
    void shouldReturnOriginalEnvelopeWhenUserIsEmpty() {
        String envelope =
            """
            <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
                <soapenv:Header/>
                <soapenv:Body>
                    <test>Hello</test>
                </soapenv:Body>
            </soapenv:Envelope>
            """;

        String result = SoapFunction.soapInsertWSUsernameToken(
            "",
            "myPassword",
            envelope
        );

        assertEquals(envelope, result);
    }

    @Test
    void shouldReturnOriginalEnvelopeWhenEnvelopeIsInvalid() {
        String invalidEnvelope = "not xml";

        String result = SoapFunction.soapInsertWSUsernameToken(
            "myUser",
            "myPassword",
            invalidEnvelope
        );

        assertEquals(invalidEnvelope, result);
    }
}
